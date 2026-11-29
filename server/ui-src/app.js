import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

const I18N = {
  zh: {
    title: 'Antigravity 账号切换',
    langToggle: 'EN',
    btnBackup: '立即备份',
    btnRefresh: '刷新',
    connecting: '正在连接宿主…',
    connectedLoading: '已连接，读取账号列表…',
    fetching: '正在拉取账号状态…',
    connectFailed: '连接失败',
    activePrefix: (label) => `当前：${label}`,
    noActive: '未检测到激活账号',
    proxyLocked: (url) => `代理已锁定：${url}`,
    proxySystem: '代理：跟随系统设置',
    backups: (n) => `本地加密备份：${n} 份`,
    emptyList: '尚未保存任何账号。请在下方保存当前已登录的账号。',
    aiswMissing: '未检测到 aisw.exe：请运行仓库根目录的 install.ps1 或将 aisw.exe 放入插件 bin/ 目录或系统 PATH。',
    credSub: (ts) => `Windows 凭据管理器${ts ? ` · 保存于 ${ts}` : ''}`,
    btnCurrent: '当前使用',
    btnSwitch: '切换并重启',
    noLogs: '暂无切换记录',
    noteMain: '提示：点击“切换并重启”后会自动写入 Windows 凭据并保留当前代理参数重启 Antigravity（约 2–4 秒），正在进行的对话会中断。各账号的插件授权独立保存，切回原号自动恢复。',
    summaryAdd: '添加新账号（登录新号后点此保存）',
    noteAddHtml: '先在设置中退出并登录新账号，然后在此填写英文 ID（如 <code>work2</code>）和显示名并保存。',
    phId: '英文 ID，如 work2',
    phLabel: '显示名，如 备用工作号',
    btnSave: '保存当前账号',
    summaryLogs: '最近切换与重启日志',
    refreshed: '状态已刷新',
    refreshErr: (m) => `刷新失败：${m}`,
    parseErr: (k) => `未解析到账号状态（返回字段：${k || '空'}）`,
    switching: (label) => `正在切换到「${label}」并保留代理设置，Antigravity 即将重启…`,
    switchOk: '已提交切换，正在快速重启…',
    switchFail: '切换失败',
    switchErr: (m) => `切换调用失败：${m}`,
    backingUp: '正在用 DPAPI 加密备份当前登录凭据…',
    backupOk: '当前登录凭据已加密备份。',
    backupFail: '备份失败',
    backupErr: (m) => `备份失败：${m}`,
    invalidId: '配置 ID 只能包含 1–32 位英文字母、数字、下划线或连字符（如 work2）。',
    saving: (label, id) => `正在备份并保存当前登录为「${label}」(${id})…`,
    saveOk: (label, id) => `已保存账号「${label}」(${id})。`,
    saveFail: '保存失败',
    saveErr: (m) => `保存失败：${m}`,
    initErr: (m, d) => `面板初始化失败：${m}${d}`,
    commErr: (m) => `通信错误：${m}`,
    scriptErr: (m) => `脚本错误：${m}`,
    unhandledErr: (m) => `未捕获异常：${m}`,
    noHostReply: ' | 未收到宿主响应',
    gotMsgs: (j) => ` | 收到消息：${j}`,
  },
  en: {
    title: 'Antigravity Account Switcher',
    langToggle: '中',
    btnBackup: 'Backup',
    btnRefresh: 'Refresh',
    connecting: 'Connecting to host…',
    connectedLoading: 'Connected, loading profiles…',
    fetching: 'Fetching account status…',
    connectFailed: 'Connection failed',
    activePrefix: (label) => `Active: ${label}`,
    noActive: 'No active account',
    proxyLocked: (url) => `Proxy locked: ${url}`,
    proxySystem: 'Proxy: System default',
    backups: (n) => `Encrypted backups: ${n}`,
    emptyList: 'No accounts saved yet. Save your current logged-in account below.',
    aiswMissing: 'aisw.exe not found: run install.ps1 or place aisw.exe in the plugin bin/ folder or system PATH.',
    credSub: (ts) => `Windows Credential Manager${ts ? ` · Saved ${ts}` : ''}`,
    btnCurrent: 'Current',
    btnSwitch: 'Switch & Restart',
    noLogs: 'No switch logs yet',
    noteMain: 'Clicking "Switch & Restart" writes Windows credentials via aisw and restarts Antigravity (~2–4s) while preserving your proxy flags. Active conversations will be interrupted.',
    summaryAdd: 'Add a new account (sign in first, then save)',
    noteAddHtml: 'Sign out and log in to your new Google account in Antigravity, then enter an ASCII profile ID (e.g. <code>work2</code>) and display label below.',
    phId: 'Profile ID, e.g. work2',
    phLabel: 'Display label, e.g. Work Alt',
    btnSave: 'Save Current',
    summaryLogs: 'Recent switch & restart logs',
    refreshed: 'Status refreshed',
    refreshErr: (m) => `Refresh failed: ${m}`,
    parseErr: (k) => `Failed to parse status payload (keys: ${k || 'none'})`,
    switching: (label) => `Switching to "${label}" and restarting Antigravity with proxy preserved…`,
    switchOk: 'Switch submitted, restarting Antigravity…',
    switchFail: 'Switch failed',
    switchErr: (m) => `Switch call failed: ${m}`,
    backingUp: 'Creating DPAPI encrypted backup of current credentials…',
    backupOk: 'Current login credential backed up with DPAPI encryption.',
    backupFail: 'Backup failed',
    backupErr: (m) => `Backup failed: ${m}`,
    invalidId: 'Profile ID must be 1–32 ASCII letters, digits, underscores, or hyphens (e.g. work2).',
    saving: (label, id) => `Backing up and saving current login as "${label}" (${id})…`,
    saveOk: (label, id) => `Saved account "${label}" (${id}).`,
    saveFail: 'Save failed',
    saveErr: (m) => `Save failed: ${m}`,
    initErr: (m, d) => `Panel initialization failed: ${m}${d}`,
    commErr: (m) => `Transport error: ${m}`,
    scriptErr: (m) => `Script error: ${m}`,
    unhandledErr: (m) => `Unhandled error: ${m}`,
    noHostReply: ' | No response from host',
    gotMsgs: (j) => ` | Messages seen: ${j}`,
  },
};

function detectLang(localeHint) {
  const raw = String(localeHint || (typeof navigator !== 'undefined' ? navigator.language : '') || 'en').toLowerCase();
  return raw.startsWith('zh') ? 'zh' : 'en';
}

let lang = detectLang();
let manualLang = false;
let currentState = null;
let busy = false;
let receivedInitialResult = false;
const recentMessages = [];

const t = () => I18N[lang];

const els = {
  titleHeading: document.getElementById('title-heading'),
  activeBadge: document.getElementById('active-badge'),
  proxyPill: document.getElementById('proxy-pill'),
  backupPill: document.getElementById('backup-pill'),
  profileList: document.getElementById('profile-list'),
  statusBanner: document.getElementById('status-banner'),
  logsBox: document.getElementById('logs-box'),
  btnLang: document.getElementById('btn-lang'),
  btnRefresh: document.getElementById('btn-refresh'),
  btnBackup: document.getElementById('btn-backup'),
  noteMain: document.getElementById('note-main'),
  summaryAdd: document.getElementById('summary-add'),
  noteAdd: document.getElementById('note-add'),
  saveForm: document.getElementById('save-form'),
  inputId: document.getElementById('input-id'),
  inputLabel: document.getElementById('input-label'),
  btnSave: document.getElementById('btn-save'),
  summaryLogs: document.getElementById('summary-logs'),
};

function applyStaticLabels() {
  const s = t();
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  if (els.titleHeading) els.titleHeading.textContent = s.title;
  if (els.btnLang) els.btnLang.textContent = s.langToggle;
  if (els.btnBackup) els.btnBackup.textContent = s.btnBackup;
  if (els.btnRefresh) els.btnRefresh.textContent = s.btnRefresh;
  if (els.noteMain) els.noteMain.textContent = s.noteMain;
  if (els.summaryAdd) els.summaryAdd.textContent = s.summaryAdd;
  if (els.noteAdd) els.noteAdd.innerHTML = s.noteAddHtml;
  if (els.inputId) els.inputId.placeholder = s.phId;
  if (els.inputLabel) els.inputLabel.placeholder = s.phLabel;
  if (els.btnSave) els.btnSave.textContent = s.btnSave;
  if (els.summaryLogs) els.summaryLogs.textContent = s.summaryLogs;
}

function showBanner(type, text) {
  if (!els.statusBanner) return;
  if (!text) {
    els.statusBanner.hidden = true;
    els.statusBanner.textContent = '';
    els.statusBanner.className = 'banner';
    return;
  }
  els.statusBanner.hidden = false;
  els.statusBanner.className = `banner banner-${type}`;
  els.statusBanner.textContent = text;
}

function setLoadingStage(stageText) {
  if (currentState) return;
  if (els.activeBadge) els.activeBadge.textContent = stageText;
  const empty = els.profileList?.querySelector('.empty-state');
  if (empty) empty.textContent = stageText;
}

applyStaticLabels();
setLoadingStage(t().connecting);

window.addEventListener('error', (ev) => {
  showBanner('error', t().scriptErr(ev?.message || ev?.error || 'unknown'));
});

window.addEventListener('unhandledrejection', (ev) => {
  const reason = ev?.reason;
  showBanner('error', t().unhandledErr(reason?.message || String(reason || 'unknown')));
});

window.addEventListener('message', (ev) => {
  try {
    const d = ev?.data;
    if (!d || typeof d !== 'object') return;
    recentMessages.push({
      jsonrpc: d.jsonrpc,
      id: d.id,
      method: d.method,
      hasResult: d.result !== undefined,
      hasError: d.error !== undefined,
      srcParent: ev.source === window.parent,
    });
    if (recentMessages.length > 6) recentMessages.shift();
  } catch {}
});

const app = new App({ name: 'Account Switcher', version: '1.0.0' }, {});

function formatTime(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 16);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
}

function setBusy(v) {
  busy = v;
  els.btnRefresh.disabled = v;
  els.btnBackup.disabled = v;
  els.btnSave.disabled = v;
  els.profileList.querySelectorAll('button').forEach((b) => {
    if (!b.dataset.alwaysDisabled) b.disabled = v;
  });
}

function extractPayload(res) {
  if (!res || typeof res !== 'object') return null;
  if (res.structuredContent && typeof res.structuredContent === 'object') {
    return res.structuredContent;
  }
  if (Array.isArray(res.content)) {
    for (const block of res.content) {
      if (block?.type === 'text' && typeof block.text === 'string') {
        const txt = block.text.trim();
        if (txt.startsWith('{') && txt.endsWith('}')) {
          try {
            const parsed = JSON.parse(txt);
            if (parsed && typeof parsed === 'object') return parsed;
          } catch {}
        }
      }
    }
  }
  return null;
}

function extractState(res) {
  const payload = extractPayload(res);
  if (!payload) return null;
  if (Array.isArray(payload.profiles)) return payload;
  if (payload.state && Array.isArray(payload.state.profiles)) return payload.state;
  return null;
}

function render(state) {
  if (!state || typeof state !== 'object') return;
  currentState = state;
  const s = t();

  const profiles = Array.isArray(state.profiles) ? state.profiles : [];
  const active = profiles.find((p) => p.active);

  els.activeBadge.textContent = active ? s.activePrefix(active.label) : s.noActive;
  els.activeBadge.className = active ? 'badge badge-active' : 'badge badge-muted';

  if (state.proxy?.enabled) {
    els.proxyPill.textContent = s.proxyLocked(state.proxy.url);
    els.proxyPill.className = 'meta-pill pill-ok';
  } else {
    els.proxyPill.textContent = s.proxySystem;
    els.proxyPill.className = 'meta-pill pill-neutral';
  }

  els.backupPill.textContent = s.backups(state.backupCount || 0);

  if (state.aiswAvailable === false) {
    showBanner('error', s.aiswMissing);
  }

  els.profileList.innerHTML = '';
  if (profiles.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = s.emptyList;
    els.profileList.appendChild(empty);
  } else {
    for (const p of profiles) {
      const card = document.createElement('div');
      card.className = p.active ? 'account-card is-active' : 'account-card';

      const info = document.createElement('div');
      info.className = 'account-info';

      const titleRow = document.createElement('div');
      titleRow.className = 'account-title-row';

      const dot = document.createElement('span');
      dot.className = p.active ? 'dot dot-on' : 'dot dot-off';
      titleRow.appendChild(dot);

      const labelEl = document.createElement('span');
      labelEl.className = 'account-label';
      labelEl.textContent = p.label || p.id;
      titleRow.appendChild(labelEl);

      const idEl = document.createElement('code');
      idEl.className = 'account-id';
      idEl.textContent = p.id;
      titleRow.appendChild(idEl);

      info.appendChild(titleRow);

      const sub = document.createElement('div');
      sub.className = 'account-sub';
      sub.textContent = s.credSub(formatTime(p.addedAt));
      info.appendChild(sub);

      const action = document.createElement('div');
      action.className = 'account-action';

      const btn = document.createElement('button');
      btn.type = 'button';
      if (p.active) {
        btn.className = 'btn btn-current';
        btn.textContent = s.btnCurrent;
        btn.disabled = true;
        btn.dataset.alwaysDisabled = '1';
      } else {
        btn.className = 'btn btn-primary';
        btn.textContent = s.btnSwitch;
        btn.disabled = busy || state.aiswAvailable === false;
        btn.addEventListener('click', () => handleSwitch(p));
      }
      action.appendChild(btn);

      card.appendChild(info);
      card.appendChild(action);
      els.profileList.appendChild(card);
    }
  }

  const logs = [...(state.switchLogs || []), ...(state.restartLogs || [])].slice(-6);
  els.logsBox.textContent = logs.length ? logs.join('\n') : s.noLogs;
}

async function refreshStatus(quiet = false) {
  if (busy) return;
  setBusy(true);
  setLoadingStage(t().fetching);
  try {
    const res = await app.callServerTool({ name: 'app_get_status', arguments: {} });
    const state = extractState(res);
    if (state) {
      render(state);
      if (!quiet) showBanner('info', t().refreshed);
    } else {
      const keys = res && typeof res === 'object' ? Object.keys(res).join(', ') : String(res);
      showBanner('error', t().parseErr(keys));
    }
  } catch (err) {
    showBanner('error', t().refreshErr(err?.message || err));
  } finally {
    setBusy(false);
  }
}

async function handleSwitch(profile) {
  if (busy) return;
  setBusy(true);
  showBanner('info', t().switching(profile.label));
  try {
    const res = await app.callServerTool({
      name: 'app_switch_account',
      arguments: { profile: profile.id },
    });
    const payload = extractPayload(res);
    if (res?.isError || payload?.ok === false) {
      const msg = payload?.error || res?.content?.[0]?.text || t().switchFail;
      showBanner('error', msg);
      setBusy(false);
    } else {
      showBanner('success', payload?.message || t().switchOk);
    }
  } catch (err) {
    showBanner('error', t().switchErr(err?.message || err));
    setBusy(false);
  }
}

async function handleBackup() {
  if (busy) return;
  setBusy(true);
  showBanner('info', t().backingUp);
  try {
    const res = await app.callServerTool({ name: 'app_backup_now', arguments: {} });
    const payload = extractPayload(res);
    if (res?.isError || payload?.ok === false) {
      showBanner('error', payload?.error || res?.content?.[0]?.text || t().backupFail);
    } else {
      const state = extractState(res);
      if (state) render(state);
      showBanner('success', t().backupOk);
    }
  } catch (err) {
    showBanner('error', t().backupErr(err?.message || err));
  } finally {
    setBusy(false);
  }
}

els.btnLang.addEventListener('click', () => {
  manualLang = true;
  lang = lang === 'zh' ? 'en' : 'zh';
  applyStaticLabels();
  if (currentState) render(currentState);
});

els.btnRefresh.addEventListener('click', () => refreshStatus(false));
els.btnBackup.addEventListener('click', () => handleBackup());

els.saveForm.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (busy) return;
  const profile = els.inputId.value.trim();
  const label = els.inputLabel.value.trim() || profile;
  if (!/^[A-Za-z0-9_-]{1,32}$/.test(profile)) {
    showBanner('error', t().invalidId);
    return;
  }
  setBusy(true);
  showBanner('info', t().saving(label, profile));
  try {
    const res = await app.callServerTool({
      name: 'app_save_current',
      arguments: { profile, label },
    });
    const payload = extractPayload(res);
    if (res?.isError || payload?.ok === false) {
      showBanner('error', payload?.error || res?.content?.[0]?.text || t().saveFail);
    } else {
      els.inputId.value = '';
      els.inputLabel.value = '';
      const state = extractState(res);
      if (state) render(state);
      showBanner('success', t().saveOk(label, profile));
    }
  } catch (err) {
    showBanner('error', t().saveErr(err?.message || err));
  } finally {
    setBusy(false);
  }
});

// Register handlers BEFORE connect()
app.onerror = (err) => {
  showBanner('error', t().commErr(err?.message || err));
};

app.ontoolresult = (result) => {
  const state = extractState(result);
  if (state) {
    receivedInitialResult = true;
    render(state);
  } else if (!currentState) {
    refreshStatus(true);
  }
};

app.onhostcontextchanged = (ctx) => {
  try {
    if (ctx?.theme) applyDocumentTheme(ctx.theme);
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
    if (!manualLang && ctx?.locale) {
      const next = detectLang(ctx.locale);
      if (next !== lang) {
        lang = next;
        applyStaticLabels();
        if (currentState) render(currentState);
      }
    }
  } catch {}
};

async function init() {
  try {
    await app.connect(undefined, { timeout: 8000 });
    try {
      const ctx = app.getHostContext();
      if (ctx?.theme) applyDocumentTheme(ctx.theme);
      if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
      if (!manualLang && ctx?.locale) {
        const next = detectLang(ctx.locale);
        if (next !== lang) {
          lang = next;
          applyStaticLabels();
        }
      }
    } catch {}
    setLoadingStage(t().connectedLoading);
    setTimeout(() => {
      if (!receivedInitialResult && !currentState) {
        refreshStatus(true);
      }
    }, 300);
  } catch (err) {
    const diag = recentMessages.length ? t().gotMsgs(JSON.stringify(recentMessages)) : t().noHostReply;
    showBanner('error', t().initErr(err?.message || err, diag));
    setLoadingStage(t().connectFailed);
  }
}

init();
