# Zentex's hands: moves the mouse visibly, clicks, types text, presses keys.
# Input comes only through env vars (never run as code):
#   BUDDY_ACTION = move | click | double | right | type | key
#   BUDDY_X, BUDDY_Y = target in physical screen pixels (move/click/double/right)
#   BUDDY_TEXT = text to type (type)     BUDDY_KEY = SendKeys code chosen by main.js from a fixed list (key)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class Hands {
  [StructLayout(LayoutKind.Sequential)] public struct P { public int X; public int Y; }
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out P p);
  [DllImport("user32.dll")] public static extern void mouse_event(int f, int x, int y, int d, int e);
}
'@
[Hands]::SetProcessDPIAware() | Out-Null   # work in real pixels, same as main.js sends

function Move-To([int]$x, [int]$y) {
  $p = New-Object Hands+P; [Hands]::GetCursorPos([ref]$p) | Out-Null
  for ($i = 1; $i -le 20; $i++) {   # glide there, so you can see Zentex moving your mouse
    $t = $i / 20; $e = 1 - [math]::Pow(1 - $t, 3)
    [Hands]::SetCursorPos([int]($p.X + ($x - $p.X) * $e), [int]($p.Y + ($y - $p.Y) * $e)) | Out-Null
    Start-Sleep -Milliseconds 12
  }
}
function Click([int]$down, [int]$up) { [Hands]::mouse_event($down, 0, 0, 0, 0); Start-Sleep -Milliseconds 40; [Hands]::mouse_event($up, 0, 0, 0, 0) }

try {
  switch ($env:BUDDY_ACTION) {
    'move'   { Move-To $env:BUDDY_X $env:BUDDY_Y }
    'click'  { Move-To $env:BUDDY_X $env:BUDDY_Y; Click 0x0002 0x0004 }
    'double' { Move-To $env:BUDDY_X $env:BUDDY_Y; Click 0x0002 0x0004; Start-Sleep -Milliseconds 70; Click 0x0002 0x0004 }
    'right'  { Move-To $env:BUDDY_X $env:BUDDY_Y; Click 0x0008 0x0010 }
    'type'   {
      # paste instead of typing key by key: works with umlauts and is instant; the old clipboard comes back
      $old = try { Get-Clipboard -Raw } catch { $null }
      Set-Clipboard -Value $env:BUDDY_TEXT
      [System.Windows.Forms.SendKeys]::SendWait('^v'); Start-Sleep -Milliseconds 250
      if ($old) { Set-Clipboard -Value $old }
    }
    'key'    { [System.Windows.Forms.SendKeys]::SendWait($env:BUDDY_KEY) }
    default  { 'ERR:unknown action'; exit }
  }
  'OK'
} catch { 'ERR:' + $_.Exception.Message }
