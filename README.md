# Antigravity Account Switcher

[English](README.md) | [简体中文](README.zh-CN.md)

A self-contained **Antigravity Plugin & MCP App** for Windows that lets you switch between multiple saved Google accounts with one click — right inside Antigravity's sidebar or side pane — while preserving proxy flags and creating DPAPI-encrypted credential backups.

## Features

- **Interactive MCP App Panel**: Opens from the left sidebar (`Account Switcher`), side pane `+` menu, or `/account-switch` slash command.
- **Auto-Bilingual UI (EN / 中文)**: Automatically matches your Antigravity locale, with a one-click `中 / EN` language toggle in the header.
- **Zero-Dependency Runtime**: `server/index.mjs` uses only Node.js built-ins and ships a pre-built single-file UI (`server/app.html`), so end users don't even need `npm install`.
- **Proxy-Preserving Fast Restart**: Automatically captures Antigravity's launch arguments (`--proxy-server`, `--proxy-bypass-list`, etc.) and Windows System Proxy settings before restarting (~2–4 seconds).
- **Encrypted Local Backups**: Uses Windows DPAPI (`CurrentUser` scope) to encrypt backups of the `gemini:antigravity` Windows Credential Manager entry (`%LOCALAPPDATA%\agy-switch-backup\`). Credentials are never printed or exposed to the model.
- **Chat-Driven Switching**: Ask Antigravity directly (e.g., *"Switch to my work account"*) via the bundled `account-switch` skill.

## Requirements

- **Windows 10 / 11 (x64)**
- **Antigravity** desktop app installed
- **Node.js >= 18** (`node` on `PATH`)
- **[aisw](https://github.com/burakdede/aisw)** (automatically downloaded and SHA256-verified by `install.ps1`, or auto-detected if already on `PATH`)

## Quick Install (Windows PowerShell)

### Option 1: One-Line Installer (Recommended)

```powershell
irm https://raw.githubusercontent.com/a221333/antigravity-account-switcher/main/install.ps1 | iex
```

This installs the plugin into `~/.gemini/config/plugins/account-switcher`, downloads `aisw.exe` from the official [`burakdede/aisw`](https://github.com/burakdede/aisw/releases) release, verifies its SHA256 checksum, and sets everything up automatically.

### Option 2: Clone Locally & Install

```powershell
git clone https://github.com/a221333/antigravity-account-switcher.git
cd antigravity-account-switcher
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

> **Tip**: If you already have `aisw` on your `PATH`, pass `-SkipAiswDownload` to `install.ps1`.

## First-Time Setup & Usage

1. Open **Antigravity** (restart once if the plugin doesn't appear immediately).
2. Click **Account Switcher** in the left sidebar (under *Plugins*), open it from the side pane `+` menu, or run `/account-switch` in chat.
3. Expand **"Add a new account"** at the bottom of the panel:
   - Enter an ASCII profile ID (e.g., `personal`) and a display label (e.g., `Personal`).
   - Click **Save Current**. The plugin automatically creates a DPAPI-encrypted backup first, then saves your current live login to `aisw` using `system-keyring`.
4. To add a second account:
   - Sign out of Antigravity and sign in with your other Google account.
   - Open the panel again and save it under another ID (e.g., `work` / `Work`).
5. From now on, click **Switch & Restart** on any saved account card — or ask Antigravity in chat to switch accounts!

## Credential Backup & Recovery (CLI)

Backups are stored in `%LOCALAPPDATA%\agy-switch-backup\gemini-antigravity_*.bin`, encrypted with Windows DPAPI (`CurrentUser`). Only the same Windows user on the same machine can decrypt them.

```powershell
# Create an encrypted backup manually
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\.gemini\config\plugins\account-switcher\scripts\credential-backup.ps1" -Action Backup

# Verify a backup against the current live credential
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\.gemini\config\plugins\account-switcher\scripts\credential-backup.ps1" -Action Verify -File "<path-to-backup.bin>"

# Restore a backup to Windows Credential Manager
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\.gemini\config\plugins\account-switcher\scripts\credential-backup.ps1" -Action Restore -File "<path-to-backup.bin>"
```

## Architecture

```text
antigravity-account-switcher/
├── plugin.json                  # Antigravity plugin manifest
├── mcp_config.json              # MCP server entry (uses ${PLUGIN_ROOT}, zero hardcoded paths)
├── install.ps1 / uninstall.ps1  # Windows installer & uninstaller
├── assets/logo.svg              # Plugin icon
├── skills/account-switch/       # Slash command & agent guidance (/account-switch)
├── scripts/
│   ├── switch-account.ps1       # Writes credentials via aisw & launches detached restart
│   ├── credential-backup.ps1    # Windows DPAPI backup / verify / restore
│   └── restart-helper.ps1       # ASCII-only fast restart helper preserving proxy flags
└── server/
    ├── index.mjs                # Zero-dependency stdio MCP App server
    ├── app.html                 # Pre-built single-file MCP App UI
    ├── build.mjs                # esbuild single-file HTML bundler
    └── ui-src/                  # Frontend UI source (template.html + app.js)
```

## Development

To modify the MCP App UI (`server/ui-src/`):

```powershell
cd server
npm install
npm run build
```

`server/index.mjs` reads `server/app.html` on every `resources/read`, so closing and reopening the panel picks up UI changes immediately.

## Uninstall

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\.gemini\config\plugins\account-switcher\uninstall.ps1"
```

> Your `~/.aisw/` profile metadata and `%LOCALAPPDATA%\agy-switch-backup\` encrypted backups are intentionally preserved on uninstall.

## Security & Privacy

- OAuth tokens and Windows Credential Manager blobs are **never** logged, returned to the LLM, or stored in plaintext by this plugin.
- Switching accounts only writes credentials via `aisw` (`system-keyring` backend) and restarts the local Antigravity process.
- All runtime logs (`switch.log`, `restart.log`) stay under `%LOCALAPPDATA%\agy-switch-backup\`.

## Acknowledgements

- Powered by **[burakdede/aisw](https://github.com/burakdede/aisw)** for multi-profile credential management.
- Built with the **[MCP Apps SDK (`@modelcontextprotocol/ext-apps`)](https://github.com/modelcontextprotocol/ext-apps)**.

## License

[MIT](LICENSE)
