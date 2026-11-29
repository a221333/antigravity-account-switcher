---
name: account-switch
description: Open the Antigravity Account Switcher MCP App panel, inspect saved local accounts, or switch between saved Google accounts on Windows (powered by aisw and Windows Credential Manager with automatic proxy preservation and fast restart). Trigger on requests like "open account switcher", "switch to work account", "打开账号切换面板", "切到工作号", or "查看当前 Antigravity 账号".
---

# Antigravity Account Switcher / 账号切换

Use the tools exposed by the `account-switcher_account-switcher-host` MCP server:

1. **Open the visual panel / 打开可视化面板**:
   Call `open_account_switcher` with `{}` to display all saved profiles, the active account, proxy status, backup count, and one-click switch buttons in the side pane or sidebar view.
2. **Direct account switch / 直接切换账号**:
   When the user explicitly asks to switch to a saved profile (e.g. `"work"`, `"personal"`, `"工作"`, `"个人"`), first remind them that Antigravity will restart and interrupt the current conversation, then call `switch_account` with `name` (matches either profile ID or display label in `~/.aisw/config.json`).
3. **Security guardrail / 安全规范**:
   Never read, decode, or output OAuth tokens or raw Windows Credential Manager secrets. Credentials remain strictly inside Windows Credential Manager and DPAPI (`CurrentUser`) encrypted backups.
