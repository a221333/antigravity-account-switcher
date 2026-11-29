param([switch]$DryRun)
# Antigravity fast restart helper (ASCII only). Preserves launch flags & proxy env.
$ErrorActionPreference = 'Continue'
$defaultExe = Join-Path $env:LOCALAPPDATA 'Programs\antigravity\Antigravity.exe'
$backupDir  = Join-Path $env:LOCALAPPDATA 'agy-switch-backup'
$rlog       = Join-Path $backupDir 'restart.log'
$argsFile   = Join-Path $backupDir 'last_args.txt'

New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
function L($m) { Add-Content -LiteralPath $rlog -Value ("{0} {1}" -f (Get-Date -Format 's'), $m) }

L "restart begin (DryRun=$DryRun, pid=$PID)"
Start-Sleep -Milliseconds 250

# 1. Detect running Antigravity executable path & capture main process CLI arguments
$runningMain = Get-CimInstance Win32_Process | Where-Object {
  $_.Name -ieq 'Antigravity.exe' -and
  $_.ExecutablePath -and
  $_.CommandLine -notmatch '--type=' -and
  $_.CommandLine -notmatch '--import='
} | Select-Object -First 1

$exe = if ($runningMain -and $runningMain.ExecutablePath -and (Test-Path -LiteralPath $runningMain.ExecutablePath)) {
  $runningMain.ExecutablePath
} elseif (Test-Path -LiteralPath $defaultExe) {
  $defaultExe
} else {
  $defaultExe
}
$appDir = Split-Path -Parent $exe

$allProcs = @(Get-CimInstance Win32_Process | Where-Object {
  $_.ExecutablePath -and $_.ExecutablePath.StartsWith($appDir, [StringComparison]::OrdinalIgnoreCase)
})
$mainProc = if ($runningMain) {
  $runningMain
} else {
  $allProcs | Where-Object {
    $_.Name -ieq 'Antigravity.exe' -and
    $_.CommandLine -notmatch '--type=' -and
    $_.CommandLine -notmatch '--import='
  } | Select-Object -First 1
}

$launchArgs = ''
if ($mainProc -and $mainProc.CommandLine) {
  $cl = $mainProc.CommandLine.Trim()
  if ($cl.StartsWith('"')) {
    $idx = $cl.IndexOf('"', 1)
    if ($idx -gt 0 -and $idx + 1 -lt $cl.Length) { $launchArgs = $cl.Substring($idx + 1).Trim() }
  } else {
    $idx = $cl.IndexOf(' ')
    if ($idx -gt 0) { $launchArgs = $cl.Substring($idx + 1).Trim() }
  }
  if ($launchArgs) { Set-Content -LiteralPath $argsFile -Value $launchArgs -Encoding ASCII }
} elseif (Test-Path -LiteralPath $argsFile) {
  $launchArgs = (Get-Content -Raw -LiteralPath $argsFile).Trim()
}

# 2. Resolve proxy from captured args or Windows System Proxy
$proxyUrl = $null
$bypassList = $null
if ($launchArgs -match '--proxy-server=([^\s"]+)') {
  $proxyUrl = $Matches[1]
}
if ($launchArgs -match '--proxy-bypass-list=([^\s"]+)') {
  $bypassList = $Matches[1]
}

if (-not $proxyUrl) {
  try {
    $inet = Get-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings' -ErrorAction SilentlyContinue
    if ($inet -and $inet.ProxyEnable -eq 1 -and $inet.ProxyServer) {
      $ps = [string]$inet.ProxyServer
      if ($ps -match 'https=([^;]+)') { $ps = $Matches[1] }
      elseif ($ps -match 'http=([^;]+)') { $ps = $Matches[1] }
      if ($ps -notmatch '^https?://') { $ps = "http://$ps" }
      $proxyUrl = $ps
    }
  } catch {}
}

if ($proxyUrl) {
  $env:HTTP_PROXY  = $proxyUrl
  $env:HTTPS_PROXY = $proxyUrl
  $env:ALL_PROXY   = $proxyUrl
  $env:NODE_USE_ENV_PROXY = '1'
  if ($bypassList) {
    $env:NO_PROXY = ($bypassList -replace ';', ',')
  } else {
    $env:NO_PROXY = 'localhost,127.0.0.1,::1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16'
  }
  if ($launchArgs -notmatch '--proxy-server=') {
    $extra = "--proxy-server=$proxyUrl"
    if ($launchArgs) { $launchArgs = "$launchArgs $extra" } else { $launchArgs = "--remote-debugging-port=0 --remote-debugging-address=127.0.0.1 $extra" }
  }
}

if (-not $launchArgs) {
  $launchArgs = '--remote-debugging-port=0'
}

L ("found {0} processes; mainPid={1}; exe={2}; proxy={3}; args={4}" -f $allProcs.Count, $(if($mainProc){$mainProc.ProcessId}else{'none'}), $exe, $(if($proxyUrl){$proxyUrl}else{'none'}), $launchArgs)
if ($DryRun) { L 'dry run: nothing killed'; exit 0 }

# 3. Fast shutdown: brief graceful close for main window (max 1.2s), then force-stop leftovers
if ($mainProc) {
  try {
    $mp = Get-Process -Id $mainProc.ProcessId -ErrorAction SilentlyContinue
    if ($mp) { [void]$mp.CloseMainWindow() }
  } catch {}
  $dl = (Get-Date).AddMilliseconds(1200)
  while ((Get-Date) -lt $dl -and (Get-Process -Id $mainProc.ProcessId -ErrorAction SilentlyContinue)) {
    Start-Sleep -Milliseconds 150
  }
}

Get-CimInstance Win32_Process | Where-Object {
  $_.ExecutablePath -and $_.ExecutablePath.StartsWith($appDir, [StringComparison]::OrdinalIgnoreCase)
} | ForEach-Object {
  Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
}

# Wait until all processes under appDir exit (poll fast, max 2s)
$dl2 = (Get-Date).AddSeconds(2)
while ((Get-Date) -lt $dl2) {
  $rem = @(Get-CimInstance Win32_Process | Where-Object {
    $_.ExecutablePath -and $_.ExecutablePath.StartsWith($appDir, [StringComparison]::OrdinalIgnoreCase)
  })
  if ($rem.Count -eq 0) { break }
  Start-Sleep -Milliseconds 150
}
Start-Sleep -Milliseconds 250

# 4. Relaunch Antigravity with preserved proxy flags & inherited proxy env vars
Start-Process -FilePath $exe -ArgumentList $launchArgs
L 'restart done'
