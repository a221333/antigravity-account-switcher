<#
  Antigravity Credential Backup / Verify / Restore (Windows Credential Manager: gemini:antigravity)
  - Backup: raw credential bytes encrypted with Windows DPAPI (CurrentUser scope)
  - Security: never prints or logs raw credential contents
  Usage:
    powershell -NoProfile -ExecutionPolicy Bypass -File credential-backup.ps1 -Action Backup
    powershell -NoProfile -ExecutionPolicy Bypass -File credential-backup.ps1 -Action Verify  -File <bin>
    powershell -NoProfile -ExecutionPolicy Bypass -File credential-backup.ps1 -Action Restore -File <bin>
#>
param(
  [Parameter(Mandatory)][ValidateSet('Backup','Verify','Restore')][string]$Action,
  [string]$File
)
$ErrorActionPreference = 'Stop'
$Target = 'gemini:antigravity'
$BackupDir = Join-Path $env:LOCALAPPDATA 'agy-switch-backup'
Add-Type -AssemblyName System.Security

if (-not ('AgyCred' -as [type])) {
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class AgyCred {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public struct CREDENTIAL {
    public int Flags; public int Type; public string TargetName; public string Comment;
    public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;
    public int CredentialBlobSize; public IntPtr CredentialBlob; public int Persist;
    public int AttributeCount; public IntPtr Attributes; public string TargetAlias; public string UserName;
  }
  [DllImport("advapi32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
  static extern bool CredRead(string target, int type, int flags, out IntPtr cred);
  [DllImport("advapi32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
  static extern bool CredWrite(ref CREDENTIAL cred, int flags);
  [DllImport("advapi32.dll")] static extern void CredFree(IntPtr cred);

  public static byte[] Read(string target, out string user, out int persist) {
    IntPtr p; user = null; persist = 0;
    if (!CredRead(target, 1, 0, out p)) return null;
    try {
      var c = (CREDENTIAL)Marshal.PtrToStructure(p, typeof(CREDENTIAL));
      var b = new byte[c.CredentialBlobSize];
      Marshal.Copy(c.CredentialBlob, b, 0, b.Length);
      user = c.UserName; persist = c.Persist; return b;
    } finally { CredFree(p); }
  }
  public static bool Write(string target, string user, int persist, byte[] blob) {
    IntPtr p = Marshal.AllocHGlobal(blob.Length);
    try {
      Marshal.Copy(blob, 0, p, blob.Length);
      var c = new CREDENTIAL { Type = 1, TargetName = target, UserName = user,
        CredentialBlob = p, CredentialBlobSize = blob.Length, Persist = persist };
      return CredWrite(ref c, 0);
    } finally { Marshal.FreeHGlobal(p); }
  }
}
"@
}

function Get-Sha([byte[]]$b) { -join ([Security.Cryptography.SHA256]::Create().ComputeHash($b) | ForEach-Object { $_.ToString('x2') }) }
function Read-Live { $u=$null; $ps=0; $b=[AgyCred]::Read($Target,[ref]$u,[ref]$ps); [pscustomobject]@{Blob=$b;User=$u;Persist=$ps} }
function Open-Backup($path) {
  $j = Get-Content -Raw -LiteralPath $path | ConvertFrom-Json
  $blob = [Security.Cryptography.ProtectedData]::Unprotect([Convert]::FromBase64String($j.data), $null, 'CurrentUser')
  [pscustomobject]@{Blob=$blob;User=$j.user;Persist=[int]$j.persist;Sha=$j.sha256}
}

switch ($Action) {
  'Backup' {
    $live = Read-Live
    if (-not $live.Blob) { throw "Credential '$Target' not found (is Antigravity signed in?)" }
    New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
    $sha = Get-Sha $live.Blob
    $enc = [Security.Cryptography.ProtectedData]::Protect($live.Blob, $null, 'CurrentUser')
    $out = Join-Path $BackupDir ("gemini-antigravity_{0}.bin" -f (Get-Date -Format 'yyyyMMdd_HHmmss'))
    [pscustomobject]@{
      target=$Target; user=$live.User; persist=$live.Persist; sha256=$sha;
      created=(Get-Date).ToString('s'); data=[Convert]::ToBase64String($enc)
    } | ConvertTo-Json | Set-Content -LiteralPath $out -Encoding UTF8
    $chk = Open-Backup $out
    if ((Get-Sha $chk.Blob) -ne $sha) { throw 'Backup read-back verification failed' }
    "Backup complete: $out"
    "UserName=$($live.User) Persist=$($live.Persist) Bytes=$($live.Blob.Length) SHA256[0..7]=$($sha.Substring(0,8))"
  }
  'Verify' {
    if (-not $File) { throw 'Please specify -File <backup.bin>' }
    $b = Open-Backup $File; $live = Read-Live
    $ls = if ($live.Blob) { Get-Sha $live.Blob } else { '(none)' }
    "Backup SHA256[0..7]=$($b.Sha.Substring(0,8))  Live SHA256[0..7]=$(if($live.Blob){$ls.Substring(0,8)}else{'(none)'})  Match=$($b.Sha -eq $ls)"
  }
  'Restore' {
    if (-not $File) { throw 'Please specify -File <backup.bin>' }
    $b = Open-Backup $File
    if ((Get-Sha $b.Blob) -ne $b.Sha) { throw 'Backup file corrupted (SHA256 mismatch)' }
    if (-not [AgyCred]::Write($Target, $b.User, $b.Persist, $b.Blob)) {
      throw "CredWrite failed, Win32 error $([Runtime.InteropServices.Marshal]::GetLastWin32Error())"
    }
    "Restored $Target. Restart Antigravity for changes to take effect."
  }
}
