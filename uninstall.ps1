<#
  Antigravity Account Switcher - Uninstaller
  Removes the plugin folder while preserving ~/.aisw/ profiles and encrypted DPAPI backups.
#>
param(
  [string]$PluginDir = (Join-Path $env:USERPROFILE '.gemini\config\plugins\account-switcher')
)

$ErrorActionPreference = 'Stop'

if (Test-Path -LiteralPath $PluginDir) {
  Remove-Item -LiteralPath $PluginDir -Recurse -Force
  Write-Host "[account-switcher] Removed plugin directory: $PluginDir" -ForegroundColor Green
} else {
  Write-Host "[account-switcher] Plugin directory not found: $PluginDir" -ForegroundColor Yellow
}

Write-Host "[account-switcher] Preserved ~/.aisw/ and %LOCALAPPDATA%\agy-switch-backup\ for safety." -ForegroundColor Cyan
Write-Host "[account-switcher] 已保留 ~/.aisw/ 账号配置与 %LOCALAPPDATA%\agy-switch-backup\ 加密备份，如需彻底清理请手动删除。" -ForegroundColor Cyan
