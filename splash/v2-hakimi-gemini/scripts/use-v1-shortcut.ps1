# Switch Desktop & Start Menu Antigravity shortcuts back to V1 (12.2s Classic Edition)
$ErrorActionPreference = 'Stop'
$v2Root = Split-Path -Parent $PSScriptRoot
$parentDir = Split-Path -Parent $v2Root
$v1Candidates = @(
  (Join-Path $parentDir 'v1-classic\AntigravitySplash.exe'),
  (Join-Path $parentDir 'AntigravitySplash.exe')
)
$splashExe = $v1Candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
$agyExe = "$env:LOCALAPPDATA\Programs\antigravity\Antigravity.exe"

if (-not $splashExe) { throw "AntigravitySplash.exe (V1) not found in $parentDir or $parentDir\v1-classic." }
$v1Root = Split-Path -Parent $splashExe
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
      $sc.WorkingDirectory = $v1Root
      if (Test-Path $agyExe) { $sc.IconLocation = "$agyExe,0" }
      $sc.Description = 'Antigravity (V1 12.2s Classic 2K 165Hz)'
      $sc.Save()
      $updated++
      Write-Host ("Switched " + $t.name + " shortcut -> V1 (" + $splashExe + ")")
    }
  }
  if ($updated -eq 0) { Write-Warning 'No existing Antigravity.lnk shortcuts found to update.' }
} finally {
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($wsh)
}
