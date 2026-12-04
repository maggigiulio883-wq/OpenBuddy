# Zentex's ears and voice, offline, using what is built into Windows (recognizer + voice).
# Language from the env var BUDDY_LANG: "en" (default) or "de".
# Protocol on stdin/stdout, one line each:
#   "listen"                 -> hears one sentence (ends when you pause), prints "TEXT:<heard>" (empty on silence)
#   "say:<rate>|<pitch>|<t>" -> speaks <t>, prints "SAID" when done. rate -10..10, pitch like +20%
# Prints "READY" at start, or "ERR:<message>" if there is no microphone.
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [Text.Encoding]::UTF8
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.Speech
function Out-Line($s) { [Console]::Out.WriteLine($s); [Console]::Out.Flush() }

$culture = if ($env:BUDDY_LANG -eq 'de') { 'de-DE' } else { 'en-US' }
$prefix = $culture.Substring(0, 2)

$tts = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voice = $tts.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -like "$prefix*" } | Select-Object -First 1
if ($voice) { $tts.SelectVoice($voice.VoiceInfo.Name) }
$tts.SetOutputToDefaultAudioDevice()
$voiceLang = if ($voice) { $voice.VoiceInfo.Culture.Name } else { $culture }

$r = $null
try {
  $r = New-Object System.Speech.Recognition.SpeechRecognitionEngine([Globalization.CultureInfo]$culture)
  $r.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar))
  $r.SetInputToDefaultAudioDevice()
  $r.EndSilenceTimeout = [TimeSpan]::FromSeconds(0.9)
  Out-Line 'READY'
} catch { Out-Line ('ERR:' + $_.Exception.Message) }

while ($null -ne ($line = [Console]::In.ReadLine())) {
  if ($line -eq 'listen') {
    $text = ''
    if ($r) { try { $res = $r.Recognize([TimeSpan]::FromSeconds(6)); if ($res) { $text = $res.Text } } catch { } }
    Out-Line ('TEXT:' + ($text -replace "[`r`n]", ' '))
  } elseif ($line.StartsWith('say:')) {
    $parts = $line.Substring(4).Split('|', 3)
    try {
      $tts.Rate = [int]$parts[0]
      $body = [Security.SecurityElement]::Escape($parts[2])
      $tts.SpeakSsml("<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='$voiceLang'><prosody pitch='$($parts[1])'>$body</prosody></speak>")
    } catch { }
    Out-Line 'SAID'
  }
}
