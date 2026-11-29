import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const APP_URI = 'ui://account-switcher/app.html';
const APP_MIME = 'text/html;profile=mcp-app';
const APP_HTML_PATH = path.join(__dirname, 'app.html');

const PLUGIN_ROOT = process.env.ACCOUNT_SWITCHER_PLUGIN_ROOT || path.resolve(__dirname, '..');
const SCRIPTS_DIR = process.env.ACCOUNT_SWITCHER_SCRIPTS_DIR || path.join(PLUGIN_ROOT, 'scripts');
const SWITCH_SCRIPT = path.join(SCRIPTS_DIR, 'switch-account.ps1');
const BACKUP_SCRIPT = path.join(SCRIPTS_DIR, 'credential-backup.ps1');

const AISW_CONFIG = path.join(os.homedir(), '.aisw', 'config.json');
const LOCAL_BACKUP_DIR = path.join(
  process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'),
  'agy-switch-backup',
);
const SWITCH_LOG = path.join(LOCAL_BACKUP_DIR, 'switch.log');
const RESTART_LOG = path.join(LOCAL_BACKUP_DIR, 'restart.log');
const LAST_ARGS_FILE = path.join(LOCAL_BACKUP_DIR, 'last_args.txt');

const SUPPORTED_VERSIONS = new Set([
  '2026-01-26',
  '2025-11-25',
  '2025-06-18',
  '2025-03-26',
  '2024-11-05',
]);

function findAiswBin() {
  const candidates = [
    process.env.AISW_BIN,
    path.join(PLUGIN_ROOT, 'bin', 'aisw.exe'),
    path.join(SCRIPTS_DIR, 'bin', 'aisw.exe'),
  ].filter(Boolean);

  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) return p;
    } catch {}
  }

  const pathEnv = process.env.PATH || process.env.Path || '';
  for (const dir of pathEnv.split(path.delimiter).filter(Boolean)) {
    for (const exe of ['aisw.exe', 'aisw']) {
      const full = path.join(dir, exe);
      try {
        if (fs.existsSync(full)) return full;
      } catch {}
    }
  }
  return null;
}

function readTailLines(filePath, maxLines = 8) {
  try {
    if (!fs.existsSync(filePath)) return [];
    const text = fs.readFileSync(filePath, 'utf8');
    return text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(-maxLines);
  } catch {
    return [];
  }
}

function detectProxyInfo() {
  const envProxy =
    process.env.HTTPS_PROXY ||
    process.env.HTTP_PROXY ||
    process.env.ALL_PROXY ||
    process.env.https_proxy ||
    process.env.http_proxy ||
    '';
  if (envProxy) return { enabled: true, url: envProxy, source: 'env' };

  try {
    if (fs.existsSync(LAST_ARGS_FILE)) {
      const args = fs.readFileSync(LAST_ARGS_FILE, 'utf8');
      const m = args.match(/--proxy-server=([^\s"]+)/);
      if (m) return { enabled: true, url: m[1], source: 'captured-args' };
    }
  } catch {}

  return { enabled: false, url: '', source: 'none' };
}

function readAiswState() {
  let raw = {};
  try {
    if (fs.existsSync(AISW_CONFIG)) {
      raw = JSON.parse(fs.readFileSync(AISW_CONFIG, 'utf8'));
    }
  } catch {}

  const active = raw?.active?.antigravity || null;
  const agyProfiles = raw?.profiles?.antigravity || {};
  const profiles = Object.entries(agyProfiles).map(([id, meta]) => ({
    id,
    label: meta?.label || id,
    authMethod: meta?.auth_method || 'o_auth',
    backend: meta?.credential_backend || 'system_keyring',
    addedAt: meta?.added_at || '',
    active: id === active,
  }));

  profiles.sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    return a.id.localeCompare(b.id);
  });

  const backups = (() => {
    try {
      if (!fs.existsSync(LOCAL_BACKUP_DIR)) return [];
      return fs
        .readdirSync(LOCAL_BACKUP_DIR)
        .filter((f) => f.endsWith('.bin'))
        .sort()
        .reverse()
        .slice(0, 5);
    } catch {
      return [];
    }
  })();

  const aiswBin = findAiswBin();

  return {
    activeProfile: active,
    profiles,
    proxy: detectProxyInfo(),
    switchLogs: readTailLines(SWITCH_LOG, 6),
    restartLogs: readTailLines(RESTART_LOG, 4),
    backupCount: backups.length,
    latestBackup: backups[0] || null,
    aiswAvailable: Boolean(aiswBin),
    scriptsAvailable: fs.existsSync(SWITCH_SCRIPT) && Boolean(aiswBin),
  };
}

function resolveProfileId(input, state) {
  const q = String(input || '').trim();
  if (!q) return null;
  const byId = state.profiles.find((p) => p.id.toLowerCase() === q.toLowerCase());
  if (byId) return byId.id;
  const byLabel = state.profiles.find((p) => p.label.toLowerCase() === q.toLowerCase());
  if (byLabel) return byLabel.id;
  if (/^[A-Za-z0-9_-]{1,32}$/.test(q)) return q;
  return null;
}

async function runPowerShellFile(scriptPath, args = [], extraEnv = {}) {
  const { stdout, stderr } = await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath, ...args],
    {
      windowsHide: true,
      timeout: 20000,
      env: { ...process.env, ...extraEnv },
      encoding: 'utf8',
    },
  );
  return { stdout: (stdout || '').trim(), stderr: (stderr || '').trim() };
}

async function doSwitchAccount(nameInput) {
  const state = readAiswState();
  const aiswBin = findAiswBin();
  if (!aiswBin) {
    throw new Error('aisw.exe not found. Run install.ps1 or place aisw.exe in plugin bin/ or system PATH.');
  }
  const profileId = resolveProfileId(nameInput, state);
  if (!profileId) {
    throw new Error(`No matching saved account profile found for: ${nameInput}`);
  }
  const target = state.profiles.find((p) => p.id === profileId);
  if (!target) {
    throw new Error(`Account profile "${profileId}" is not saved in aisw yet.`);
  }
  if (!fs.existsSync(SWITCH_SCRIPT)) {
    throw new Error(`Switch script not found: ${SWITCH_SCRIPT}`);
  }

  const res = await runPowerShellFile(
    SWITCH_SCRIPT,
    ['-Name', profileId, '-AiswPath', aiswBin],
    { AISW_BIN: aiswBin },
  );
  return {
    ok: true,
    targetProfile: profileId,
    targetLabel: target.label,
    message: `Switching to "${target.label}" (${profileId}). Antigravity will restart in ~2–4s with proxy settings preserved.`,
    output: res.stdout,
  };
}

async function doSaveCurrentAccount(profileInput, labelInput) {
  const profileId = String(profileInput || '').trim();
  const label = String(labelInput || profileId).trim();
  if (!/^[A-Za-z0-9_-]{1,32}$/.test(profileId)) {
    throw new Error('Profile ID must be 1–32 ASCII letters, digits, underscores, or hyphens (e.g. work2, lab).');
  }
  const aiswBin = findAiswBin();
  if (!aiswBin) {
    throw new Error('aisw.exe not found. Run install.ps1 or place aisw.exe in plugin bin/ or system PATH.');
  }

  let backupMsg = '';
  if (fs.existsSync(BACKUP_SCRIPT)) {
    const bk = await runPowerShellFile(BACKUP_SCRIPT, ['-Action', 'Backup']);
    backupMsg = bk.stdout;
  }

  const { stdout } = await execFileAsync(
    aiswBin,
    [
      'add',
      'antigravity',
      profileId,
      '--from-live',
      '--credential-backend',
      'system-keyring',
      '--label',
      label,
      '--set-active',
    ],
    { windowsHide: true, timeout: 15000, encoding: 'utf8' },
  );

  return {
    ok: true,
    profile: profileId,
    label,
    backupOutput: backupMsg,
    aiswOutput: (stdout || '').trim(),
    state: readAiswState(),
  };
}

async function doBackupNow() {
  if (!fs.existsSync(BACKUP_SCRIPT)) {
    throw new Error(`Backup script not found: ${BACKUP_SCRIPT}`);
  }
  const bk = await runPowerShellFile(BACKUP_SCRIPT, ['-Action', 'Backup']);
  return {
    ok: true,
    output: bk.stdout,
    state: readAiswState(),
  };
}

const TOOLS = [
  {
    name: 'open_account_switcher',
    title: 'Account Switcher',
    description: 'Open the Antigravity Account Switcher panel to view saved profiles, active identity, proxy status, and switch accounts with one click.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    _meta: {
      ui: {
        resourceUri: APP_URI,
      },
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'global', title: 'Account Switcher' },
          { type: 'aux_pane', title: 'Account Switcher' },
        ],
      },
    },
  },
  {
    name: 'switch_account',
    title: 'Switch Antigravity Account',
    description: 'Switch Antigravity to a saved local profile (by profile ID or display label) and restart while preserving proxy settings.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Target account profile ID or display label (e.g. personal, work).',
        },
      },
      required: ['name'],
      additionalProperties: false,
    },
    _meta: {
      ui: {
        visibility: ['model', 'app'],
      },
    },
  },
  {
    name: 'app_get_status',
    title: 'Get Account Switcher Status',
    description: 'App-only tool: return saved Antigravity profiles, proxy configuration, backup count, and recent logs.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  {
    name: 'app_switch_account',
    title: 'Panel One-Click Account Switch',
    description: 'App-only tool: write target credentials via aisw and trigger a fast proxy-preserving restart.',
    inputSchema: {
      type: 'object',
      properties: {
        profile: {
          type: 'string',
          description: 'Target profile ID or display label.',
        },
      },
      required: ['profile'],
      additionalProperties: false,
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  {
    name: 'app_save_current',
    title: 'Save Current Logged-In Account',
    description: 'App-only tool: create an encrypted DPAPI backup and save the current live login to aisw using system-keyring.',
    inputSchema: {
      type: 'object',
      properties: {
        profile: {
          type: 'string',
          description: 'ASCII profile ID (1–32 letters, digits, underscore, or hyphen).',
        },
        label: {
          type: 'string',
          description: 'Human-readable display name.',
        },
      },
      required: ['profile', 'label'],
      additionalProperties: false,
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  {
    name: 'app_backup_now',
    title: 'Backup Current Credential Now',
    description: 'App-only tool: create a DPAPI (CurrentUser) encrypted backup of the live gemini:antigravity credential.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
];

function summarizeState(state) {
  const activeObj = state.profiles.find((p) => p.active);
  const activeText = activeObj ? `${activeObj.label} (${activeObj.id})` : 'None detected';
  const listText = state.profiles
    .map((p) => `- ${p.label} (${p.id})${p.active ? ' [active]' : ''}`)
    .join('\n');
  const proxyText = state.proxy.enabled ? state.proxy.url : 'System default / none detected';
  const aiswWarn = state.aiswAvailable ? '' : '\nWarning: aisw.exe not found (run install.ps1).';
  return `Active account: ${activeText}\nProxy: ${proxyText}\nSaved accounts:\n${listText || '(none)'}${aiswWarn}`;
}

async function handleToolCall(name, args = {}) {
  try {
    if (name === 'open_account_switcher') {
      const state = readAiswState();
      return {
        content: [{ type: 'text', text: summarizeState(state) }],
        structuredContent: state,
      };
    }

    if (name === 'app_get_status') {
      const state = readAiswState();
      return {
        content: [{ type: 'text', text: JSON.stringify(state) }],
        structuredContent: state,
      };
    }

    if (name === 'switch_account') {
      const res = await doSwitchAccount(args?.name);
      return {
        content: [{ type: 'text', text: res.message }],
        structuredContent: res,
      };
    }

    if (name === 'app_switch_account') {
      const res = await doSwitchAccount(args?.profile);
      return {
        content: [{ type: 'text', text: JSON.stringify(res) }],
        structuredContent: res,
      };
    }

    if (name === 'app_save_current') {
      const res = await doSaveCurrentAccount(args?.profile, args?.label);
      return {
        content: [{ type: 'text', text: JSON.stringify(res) }],
        structuredContent: res,
      };
    }

    if (name === 'app_backup_now') {
      const res = await doBackupNow();
      return {
        content: [{ type: 'text', text: JSON.stringify(res) }],
        structuredContent: res,
      };
    }

    return {
      isError: true,
      content: [{ type: 'text', text: `Unknown tool: ${name}` }],
    };
  } catch (err) {
    const msg = err?.message || String(err);
    return {
      isError: true,
      content: [{ type: 'text', text: msg }],
      structuredContent: { ok: false, error: msg },
    };
  }
}

async function handleRequest(msg) {
  if (!msg || typeof msg !== 'object') return null;
  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== undefined;
  const method = String(msg.method || '');

  if (!hasId) {
    return null;
  }

  const id = msg.id;

  if (method === 'initialize') {
    const reqVer = String(msg.params?.protocolVersion || '').trim();
    const protocolVersion = SUPPORTED_VERSIONS.has(reqVer) ? reqVer : '2025-11-25';
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion,
        capabilities: {
          tools: {},
          resources: {},
        },
        serverInfo: {
          name: 'account-switcher-host',
          version: '1.0.0',
        },
      },
    };
  }

  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }

  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  }

  if (method === 'tools/call') {
    const result = await handleToolCall(msg.params?.name, msg.params?.arguments || {});
    return { jsonrpc: '2.0', id, result };
  }

  if (method === 'resources/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        resources: [
          {
            uri: APP_URI,
            name: 'Account Switcher Panel',
            description: 'Interactive multi-account switcher UI for Antigravity on Windows',
            mimeType: APP_MIME,
            _meta: {
              ui: {
                prefersBorder: false,
              },
            },
          },
        ],
      },
    };
  }

  if (method === 'resources/templates/list') {
    return { jsonrpc: '2.0', id, result: { resourceTemplates: [] } };
  }

  if (method === 'resources/read') {
    const uri = msg.params?.uri;
    if (uri !== APP_URI) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32602, message: `Unknown resource URI: ${uri}` },
      };
    }
    const html = fs.readFileSync(APP_HTML_PATH, 'utf8');
    return {
      jsonrpc: '2.0',
      id,
      result: {
        contents: [
          {
            uri: APP_URI,
            mimeType: APP_MIME,
            text: html,
            _meta: {
              ui: {
                prefersBorder: false,
              },
            },
          },
        ],
      },
    };
  }

  if (method === 'prompts/list') {
    return { jsonrpc: '2.0', id, result: { prompts: [] } };
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

function send(obj) {
  if (!obj) return;
  try {
    process.stdout.write(`${JSON.stringify(obj)}\n`);
  } catch {}
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return;
  }
  const resp = await handleRequest(parsed);
  if (resp) send(resp);
});

process.stdin.on('end', () => process.exit(0));
process.stdout.on('error', () => process.exit(0));
