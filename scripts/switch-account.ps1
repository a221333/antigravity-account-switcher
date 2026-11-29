<#
  Antigravity Account Switcher - Switch Script
  Usage:
    powershell -NoProfile -ExecutionPolicy Bypass -File switch-account.ps1 -Name <profileIdOrLabel> [-DryRun]
  Flow:
    Resolve profile ID -> write credential via aisw -> verify active state -> launch detached restart helper
#>
param(
  [Parameter(Mandatory)][string]$Name,
  [string]$AiswPath,
  [switch]$DryRun
)
$ErrorActionPreference = 'Stop'

$Here       = Split-Path -Parent $MyInvocation.MyCommand.Path
$PluginRoot = Split-Path -Parent $Here
$BackupDir  = Join-Path $env:LOCALAPPDATA 'agy-switch-backup'
$LogFile    = Join-Path $BackupDir 'switch.log'
$AiswConfig = Join-Path $env:USERPROFILE '.aisw\config.json'

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

function Log([string]$m) {
  $line = "{0} {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $m
  Add-Content -LiteralPath $LogFile -Value $line -Encoding UTF8
  Write-Host $line
}

function Resolve-AiswBin {
  $candidates = @(
    $AiswPath,
    $env:AISW_BIN,
    (Join-Path $PluginRoot 'bin\aisw.exe'),
    (Join-Path $Here 'bin\aisw.exe')
  ) | Where-Object { $_ }
  foreach ($c in $candidates) {
    if (Test-Path -LiteralPath $c) { return $c }
  }
  $cmd = Get-Command aisw -ErrorAction SilentlyContinue
  if ($cmd -and $cmd.Source) { return $cmd.Source }
  throw "aisw.exe not found. Run install.ps1 or place aisw.exe in plugin bin/ or system PATH."
}

function Resolve-ProfileId([string]$Query) {
  $q = $Query.Trim()
  if (Test-Path -LiteralPath $AiswConfig) {
    try {
      $cfg = Get-Content -Raw -LiteralPath $AiswConfig -Encoding UTF8 | ConvertFrom-Json
      $agy = $cfg.profiles.antigravity
      if ($agy) {
        foreach ($prop in $agy.PSObject.Properties) {
          if ($prop.Name -ieq $q) { return $prop.Name }
        }
        foreach ($prop in $agy.PSObject.Properties) {
          if ($prop.Value.label -and ($prop.Value.label -ieq $q)) { return $prop.Name }
        }
      }
    } catch {}
  }
  if ($q -match '^[A-Za-z0-9_-]{1,32}$') { return $q }
  throw "Unknown account profile: $Query (not found in ~/.aisw/config.json)"
}

$Aisw = Resolve-AiswBin
$ProfileName = Resolve-ProfileId $Name

Log "Switch begin -> $ProfileName"
if ($DryRun) {
  Log "DryRun: skipping aisw credential write"
  $out = ""
  $global:LASTEXITCODE = 0
} else {
  $out = & $Aisw use antigravity $ProfileName 2>&1 | Out-String
}
if ($LASTEXITCODE -ne 0) { throw "aisw use failed: $out" }

$st = & $Aisw list 2>&1 | Out-String
if (-not $DryRun -and $st -notmatch ([regex]::Escape($ProfileName) + '[^\r\n]*\[active\]')) {
  throw "Post-switch verification failed:`n$st"
}
if (-not $DryRun) { Log "Credential written (aisw active = $ProfileName)" }

# Copy restart helper to a pure ASCII path before invoking ShellExecute (avoids Unicode/long-arg issues).
$Helper = Join-Path $BackupDir 'restart.ps1'
Copy-Item -LiteralPath (Join-Path $Here 'restart-helper.ps1') -Destination $Helper -Force
$args2 = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Helper`""
if ($DryRun) { $args2 += ' -DryRun' }
(New-Object -ComObject Shell.Application).ShellExecute('powershell.exe', $args2, '', 'open', 0)
Log "Submitted Antigravity restart (DryRun=$DryRun, restart log: $(Join-Path $BackupDir 'restart.log'))"
