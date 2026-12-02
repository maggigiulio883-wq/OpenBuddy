# Sends a Discord message the way a person would: brings the Discord app to the front,
# opens the quick switcher (Ctrl+K), pastes the name, then pastes the message and presses Enter.
# Recipient and text come in through the env vars BUDDY_TO and BUDDY_MSG (never run as code).
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.Windows.Forms
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class Win {
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, int flags, int extra);
}
'@
$to = $env:BUDDY_TO; $msg = $env:BUDDY_MSG
if (-not $to -or -not $msg) { 'ERR:Empfaenger oder Nachricht fehlt'; exit }

function Get-DiscordWindow { Get-Process Discord -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1 }
$p = Get-DiscordWindow
if (-not $p) {
  $upd = Join-Path $env:LOCALAPPDATA 'Discord\Update.exe'
  if (-not (Test-Path $upd)) { 'ERR:Discord ist nicht installiert'; exit }
  Start-Process $upd -ArgumentList '--processStart Discord.exe'
  for ($i = 0; $i -lt 25 -and -not $p; $i++) { Start-Sleep 1; $p = Get-DiscordWindow }
  if (-not $p) { 'ERR:Discord-Fenster nicht gefunden'; exit }
  Start-Sleep 3
}
[Win]::ShowWindow($p.MainWindowHandle, 9) | Out-Null       # restore if minimized
[Win]::keybd_event(0x12, 0, 0, 0); [Win]::keybd_event(0x12, 0, 2, 0)  # tap Alt so Windows allows focus change
[Win]::SetForegroundWindow($p.MainWindowHandle) | Out-Null
Start-Sleep -Milliseconds 500

$oldClip = try { Get-Clipboard -Raw } catch { $null }
$send = [System.Windows.Forms.SendKeys]
$send::SendWait('{ESC}'); Start-Sleep -Milliseconds 200
$send::SendWait('^k'); Start-Sleep -Milliseconds 700
Set-Clipboard -Value $to; $send::SendWait('^v'); Start-Sleep -Milliseconds 1200
$send::SendWait('{ENTER}'); Start-Sleep -Milliseconds 1500
Set-Clipboard -Value $msg; $send::SendWait('^v'); Start-Sleep -Milliseconds 400
$send::SendWait('{ENTER}'); Start-Sleep -Milliseconds 300
if ($oldClip) { Set-Clipboard -Value $oldClip }
'OK'
