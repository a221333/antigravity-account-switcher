# Antigravity 账号切换插件（Account Switcher）

**简体中文** | [English](README.en.md)

一个适用于 Windows 的 **Antigravity 独立插件与可视化 MCP App 面板**，可在 Antigravity 左侧边栏或右侧面板中**一键切换多个本地已保存的 Google 账号**，自动保留代理启动参数并支持 DPAPI 本地加密凭据备份。

## 界面效果预览

![Antigravity 账号切换面板（中文界面示意图）](assets/preview-panel-zh.png)

<details>
<summary>查看英文界面预览（面板右上角支持 中 / EN 一键切换）</summary>

![Antigravity Account Switcher Panel (English UI Preview)](assets/preview-panel-en.png)

</details>

## 使用流程与工作原理

![使用流程与本地安全架构示意图](assets/workflow-overview.png)

## 核心特性

- **可视化 MCP App 面板**：支持从左侧边栏、侧边面板 `+` 号菜单或对话斜杠命令 `/account-switch` 打开。
- **中英文双语界面**：自动根据 Antigravity 语言环境切换中文 / 英文，并支持右上角 `中 / EN` 一键切换。
- **零运行时依赖**：`server/index.mjs` 仅使用 Node.js 内置模块，仓库内置预构建单文件面板 `server/app.html`，普通用户安装时无需执行 `npm install`。
- **自动保留代理快速重启**：切换时自动捕获 Antigravity 主进程的代理参数（`--proxy-server`、`--proxy-bypass-list` 等）及 Windows 系统代理设置，脱离进程树后约 2–4 秒完成重启。
- **DPAPI 本地加密备份**：保存新账号或手动备份时，使用 Windows DPAPI（`CurrentUser` 作用域）加密备份 Windows 凭据管理器中的 `gemini:antigravity` 条目至 `%LOCALAPPDATA%\agy-switch-backup\`，绝不向模型或日志输出凭据明文。
- **支持对话直接切换**：内置 `account-switch` 技能，可直接对 Antigravity 说“打开账号切换面板”“切到工作号”等指令。

## 环境要求

- **Windows 10 / 11 (x64)**
- 已安装 **Antigravity** 桌面端
- **Node.js >= 18**（需在 `PATH` 中）
- **[aisw](https://github.com/burakdede/aisw)**（运行 `install.ps1` 会自动从官方 GitHub Release 下载并校验 SHA256；若系统 `PATH` 中已有 `aisw` 则直接复用）

## 快速安装（Windows PowerShell）

### 方式一：一键远程安装（推荐）

```powershell
irm https://raw.githubusercontent.com/a221333/antigravity-account-switcher/main/install.ps1 | iex
```

脚本会自动将插件安装到 `~/.gemini/config/plugins/account-switcher`，并从 [`burakdede/aisw`](https://github.com/burakdede/aisw/releases) 下载对应 Windows 版本的 `aisw.exe` 及校验 SHA256。

### 方式二：本地克隆安装

```powershell
git clone https://github.com/a221333/antigravity-account-switcher.git
cd antigravity-account-switcher
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

> **提示**：如果你本机 `PATH` 中已经安装过 `aisw`，可在运行 `install.ps1` 时加上 `-SkipAiswDownload`。

## 首次配置与使用

1. 打开 **Antigravity**（如插件未立即出现，重启一次 Antigravity 即可自动加载）。
2. 在左侧边栏「插件」中点击 **Account Switcher**，或在侧边面板点击 `+` 号，或在对话中输入 `/account-switch` 打开面板。
3. 展开面板底部的 **「添加新账号（登录新号后点此保存）」**：
   - 输入英文配置 ID（如 `personal`）和显示名（如 `个人`）；
   - 点击 **保存当前账号**。插件会先自动执行一次 DPAPI 加密备份，再调用 `aisw` 将当前登录态存入 Windows 凭据管理器（`system-keyring`）。
4. 添加第二个账号：
   - 在 Antigravity 设置中退出当前账号并登录另一个 Google 账号；
   - 再次打开面板，按同样方式保存为另一个配置（如 `work` / `工作`）。
5. 之后只需点击目标账号卡片上的 **切换并重启**，或在对话中直接说“切到工作号”即可完成切换！

## 凭据备份与恢复（命令行）

加密备份默认保存在 `%LOCALAPPDATA%\agy-switch-backup\gemini-antigravity_*.bin`，使用 Windows DPAPI（`CurrentUser`）加密，仅本机当前 Windows 用户可解密。

```powershell
# 手动创建一次加密备份
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\.gemini\config\plugins\account-switcher\scripts\credential-backup.ps1" -Action Backup

# 校对某个备份文件与当前在线凭据是否一致
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\.gemini\config\plugins\account-switcher\scripts\credential-backup.ps1" -Action Verify -File "<备份文件路径.bin>"

# 从备份文件恢复凭据到 Windows 凭据管理器（恢复后需重启 Antigravity）
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\.gemini\config\plugins\account-switcher\scripts\credential-backup.ps1" -Action Restore -File "<备份文件路径.bin>"
```

## 目录结构

```text
antigravity-account-switcher/
├── plugin.json                  # Antigravity 插件清单
├── mcp_config.json              # MCP 服务配置（仅使用 ${PLUGIN_ROOT}，无个人硬编码路径）
├── install.ps1 / uninstall.ps1  # Windows 一键安装 / 卸载脚本
├── assets/                      # 插件图标与使用示意图
├── skills/account-switch/       # 对话技能与斜杠命令 (/account-switch)
├── scripts/
│   ├── switch-account.ps1       # 调用 aisw 写入凭据并脱离进程树触发重启
│   ├── credential-backup.ps1    # Windows DPAPI 凭据加密备份 / 校验 / 恢复
│   └── restart-helper.ps1       # 纯 ASCII 快速重启助手（保留代理与启动参数）
└── server/
    ├── index.mjs                # 零依赖 stdio MCP App 服务端
    ├── app.html                 # 预构建单文件 MCP App 前端页面
    ├── build.mjs                # esbuild 单文件 HTML 构建脚本
    └── ui-src/                  # 前端源码（template.html + app.js）
```

## 二次开发与构建

如需修改面板前端源码（`server/ui-src/`）：

```powershell
cd server
npm install
npm run build
```

`server/index.mjs` 每次打开视图都会实时读取 `server/app.html`，因此重新构建后关闭并重开面板即可看到修改。

## 卸载

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\.gemini\config\plugins\account-switcher\uninstall.ps1"
```

> 出于数据安全考虑，卸载不会自动删除 `~/.aisw/` 账号元数据与 `%LOCALAPPDATA%\agy-switch-backup\` 加密备份，如需彻底清理请手动删除。

## 安全与隐私说明

- 插件在任何情况下都不会读取、打印或向 AI 模型发送 OAuth Token 明文。
- 所有账号凭据均由 Windows 凭据管理器与 DPAPI（`CurrentUser`）保护。
- 切换与重启日志均仅保存在本机 `%LOCALAPPDATA%\agy-switch-backup\` 目录中。

## 致谢

- 多账号凭据底层切换由 **[burakdede/aisw](https://github.com/burakdede/aisw)** 提供支持。
- 交互式面板基于 **[MCP Apps SDK (`@modelcontextprotocol/ext-apps`)](https://github.com/modelcontextprotocol/ext-apps)** 构建。

## 开源协议

[MIT](LICENSE)
