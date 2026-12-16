# Switch Desktop & Start Menu Antigravity shortcuts to V2 (15s Hakimi x Gemini Edition)
$ErrorActionPreference = 'Stop'
$v2Root = Split-Path -Parent $PSScriptRoot
$splashExe = Join-Path $v2Root 'AntigravitySplashV2.exe'
$agyExe = "$env:LOCALAPPDATA\Programs\antigravity\Antigravity.exe"

if (-not (Test-Path $splashExe)) { throw "AntigravitySplashV2.exe not found." }
$wsh = New-Object -ComObject WScript.Shell
try {
  $desktopDirs = @([Environment]::GetFolderPath('Desktop'), (Join-Path $env:USERPROFILE 'Desktop')) | Select-Object -Unique
  $targets = @()
  foreach ($d in $desktopDirs) {
    if ($d -and (Test-Path $d)) {
      $targets += @{ name = "Desktop ($d)"; path = (Join-Path $d 'Antigravity.lnk') }
    }
  }
  $targets += @{ name = 'StartMenu'; path = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Antigravity.lnk" }

  $updated = 0
  foreach ($t in $targets) {
    if (Test-Path $t.path) {
      $sc = $wsh.CreateShortcut($t.path)
      $sc.TargetPath = $splashExe
      $sc.Arguments = '--remote-debugging-port=0'
      $sc.WorkingDirectory = $v2Root
      if (Test-Path $agyExe) { $sc.IconLocation = "$agyExe,0" }
      $sc.Description = 'Antigravity (V2 15s Hakimi x Gemini 2K 165Hz)'
      $sc.Save()
      $updated++
      Write-Host ("Switched " + $t.name + " shortcut -> V2 (" + $splashExe + ")")
    }
  }
  if ($updated -eq 0) { Write-Warning 'No existing Antigravity.lnk shortcuts found to update.' }
} finally {
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($wsh)
}
