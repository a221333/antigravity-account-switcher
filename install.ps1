<#
  Antigravity Account Switcher - Windows One-Click Installer
  Supports both local execution (.\install.ps1) and remote execution:
    irm https://raw.githubusercontent.com/a221333/antigravity-account-switcher/main/install.ps1 | iex
#>
param(
  [string]$PluginDir = (Join-Path $env:USERPROFILE '.gemini\config\plugins\account-switcher'),
  [string]$AiswVersion = 'v0.3.11',
  [string]$RepoZipUrl = 'https://github.com/a221333/antigravity-account-switcher/archive/refs/heads/main.zip',
  [switch]$SkipAiswDownload
)

$ErrorActionPreference = 'Stop'

function Info([string]$msg) { Write-Host "[account-switcher] $msg" -ForegroundColor Cyan }
function Ok([string]$msg)   { Write-Host "[account-switcher] $msg" -ForegroundColor Green }
function Warn([string]$msg) { Write-Host "[account-switcher] $msg" -ForegroundColor Yellow }

# 1. Check Node.js >= 18
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
  throw "Node.js is required (>= 18). Install from https://nodejs.org/ and re-run."
}
$nodeVerRaw = (& node -v).Trim()
if ($nodeVerRaw -match '^v(\d+)\.') {
  if ([int]$Matches[1] -lt 18) {
    throw "Node.js $nodeVerRaw detected; Node.js >= 18 is required."
  }
}
Info "Node.js $nodeVerRaw detected."

# 2. Locate source root (local clone or downloaded GitHub archive)
$ScriptRoot = if ($PSScriptRoot) { $PSScriptRoot } else { $null }
$TempRoot = $null
if ($ScriptRoot -and (Test-Path -LiteralPath (Join-Path $ScriptRoot 'plugin.json')) -and (Test-Path -LiteralPath (Join-Path $ScriptRoot 'server\index.mjs'))) {
  $SourceRoot = $ScriptRoot
  Info "Installing from local directory: $SourceRoot"
} else {
  $TempRoot = Join-Path ([IO.Path]::GetTempPath()) ("agy-acct-switcher-" + [guid]::NewGuid().ToString('N').Substring(0, 8))
  $ZipPath = Join-Path $TempRoot 'repo.zip'
  New-Item -ItemType Directory -Force -Path $TempRoot | Out-Null
  Info "Downloading plugin bundle from $RepoZipUrl ..."
  Invoke-WebRequest -Uri $RepoZipUrl -OutFile $ZipPath -UseBasicParsing
  Expand-Archive -Path $ZipPath -DestinationPath $TempRoot -Force
  $extracted = Get-ChildItem -LiteralPath $TempRoot -Directory | Select-Object -First 1
  if (-not $extracted) { throw "Failed to extract plugin archive." }
  $SourceRoot = $extracted.FullName
}

try {
  # 3. Copy plugin files to target directory (skip if source == target)
  $resolvedTarget = [IO.Path]::GetFullPath($PluginDir)
  $resolvedSource = [IO.Path]::GetFullPath($SourceRoot)
  if ($resolvedTarget -ine $resolvedSource) {
    New-Item -ItemType Directory -Force -Path $resolvedTarget | Out-Null
    foreach ($file in @('plugin.json', 'mcp_config.json', 'README.md', 'README.zh-CN.md', 'LICENSE', 'install.ps1', 'uninstall.ps1')) {
      $src = Join-Path $resolvedSource $file
      if (Test-Path -LiteralPath $src) {
        Copy-Item -LiteralPath $src -Destination (Join-Path $resolvedTarget $file) -Force
      }
    }
    foreach ($dir in @('assets', 'skills', 'scripts')) {
      $srcDir = Join-Path $resolvedSource $dir
      if (Test-Path -LiteralPath $srcDir) {
        $dstDir = Join-Path $resolvedTarget $dir
        New-Item -ItemType Directory -Force -Path $dstDir | Out-Null
        Copy-Item -Path (Join-Path $srcDir '*') -Destination $dstDir -Recurse -Force
      }
    }
    $dstServer = Join-Path $resolvedTarget 'server'
    New-Item -ItemType Directory -Force -Path $dstServer | Out-Null
    foreach ($sf in @('index.mjs', 'app.html', 'build.mjs', 'package.json')) {
      $src = Join-Path $resolvedSource "server\$sf"
      if (Test-Path -LiteralPath $src) {
        Copy-Item -LiteralPath $src -Destination (Join-Path $dstServer $sf) -Force
      }
    }
    $srcUi = Join-Path $resolvedSource 'server\ui-src'
    if (Test-Path -LiteralPath $srcUi) {
      $dstUi = Join-Path $dstServer 'ui-src'
      New-Item -ItemType Directory -Force -Path $dstUi | Out-Null
      Copy-Item -Path (Join-Path $srcUi '*') -Destination $dstUi -Recurse -Force
    }
  }
  Ok "Plugin installed to: $resolvedTarget"

  # 4. Ensure aisw.exe is available (verify SHA256 when downloading)
  $binDir = Join-Path $resolvedTarget 'bin'
  $aiswExe = Join-Path $binDir 'aisw.exe'
  $pathAisw = Get-Command aisw -ErrorAction SilentlyContinue
  if (Test-Path -LiteralPath $aiswExe) {
    Ok "Found existing aisw.exe: $aiswExe"
  } elseif ($pathAisw -and $pathAisw.Source) {
    Ok "Found aisw on PATH: $($pathAisw.Source)"
  } elseif (-not $SkipAiswDownload) {
    New-Item -ItemType Directory -Force -Path $binDir | Out-Null
    $baseUrl = "https://github.com/burakdede/aisw/releases/download/$AiswVersion"
    $binUrl  = "$baseUrl/aisw-x86_64-pc-windows-msvc.exe"
    $shaUrl  = "$baseUrl/aisw-x86_64-pc-windows-msvc.exe.sha256"
    Info "Downloading aisw $AiswVersion for Windows from burakdede/aisw..."
    $tmpExe = Join-Path $binDir 'aisw.exe.tmp'
    Invoke-WebRequest -Uri $binUrl -OutFile $tmpExe -UseBasicParsing
    try {
      $shaText = (Invoke-WebRequest -Uri $shaUrl -UseBasicParsing).Content.Trim()
      $expected = ($shaText -split '\s+')[0].ToLowerInvariant()
      $actual = (Get-FileHash -LiteralPath $tmpExe -Algorithm SHA256).Hash.ToLowerInvariant()
      if ($expected -and $actual -ne $expected) {
        Remove-Item -LiteralPath $tmpExe -Force -ErrorAction SilentlyContinue
        throw "SHA256 mismatch for aisw.exe (expected $expected, got $actual)"
      }
      Ok "SHA256 verified ($($actual.Substring(0, 12))...)"
    } catch {
      if ($_.Exception.Message -like 'SHA256 mismatch*') { throw }
      Warn "Could not verify remote .sha256 file ($($_.Exception.Message)); continuing."
    }
    Move-Item -LiteralPath $tmpExe -Destination $aiswExe -Force
    Ok "Saved aisw.exe to: $aiswExe"
  } else {
    Warn "Skipped aisw.exe download (-SkipAiswDownload). Place aisw.exe in $binDir or on PATH."
  }

  Write-Host ""
  Ok "Installation complete! / 安装完成！"
  Write-Host "  1. Antigravity automatically discovers plugins in ~/.gemini/config/plugins/."
  Write-Host "     Antigravity 会自动发现 ~/.gemini/config/plugins/ 下的插件（如未显示，可重启 Antigravity）。"
  Write-Host "  2. Open 'Account Switcher' from the left sidebar or run /account-switch."
  Write-Host "     在左侧边栏点击「Account Switcher」或在对话中输入 /account-switch 打开面板。"
  Write-Host "  3. Save your current logged-in account first via 'Add a new account' in the panel."
  Write-Host "     首次使用请在面板底部「添加新账号」保存当前登录的账号。"
} finally {
  if ($TempRoot -and (Test-Path -LiteralPath $TempRoot)) {
    Remove-Item -LiteralPath $TempRoot -Recurse -Force -ErrorAction SilentlyContinue
  }
}
