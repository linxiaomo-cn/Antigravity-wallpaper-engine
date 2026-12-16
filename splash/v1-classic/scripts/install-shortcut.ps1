# Bind local Antigravity shortcuts (Desktop & Start Menu) to launch through AntigravitySplash.exe
# Automatically backs up original .lnk files to backup_shortcuts/ for 1-click restoration!
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$splashExe = Join-Path $root 'AntigravitySplash.exe'
$backupDir = Join-Path $root 'backup_shortcuts'
$agyExe = "$env:LOCALAPPDATA\Programs\antigravity\Antigravity.exe"

if (-not (Test-Path $splashExe)) {
  throw "AntigravitySplash.exe not found. Please run scripts\build.ps1 first."
}

New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
$wsh = New-Object -ComObject WScript.Shell
try {
  $desktopDir = [Environment]::GetFolderPath('Desktop')
  $targets = @(
    @{ name = 'Desktop'; path = (Join-Path $desktopDir 'Antigravity.lnk') },
    @{ name = 'StartMenu'; path = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Antigravity.lnk" }
  )

  foreach ($t in $targets) {
    if (Test-Path $t.path) {
      $sc = $wsh.CreateShortcut($t.path)
      $existingTarget = [string]$sc.TargetPath
      $isAlreadySplash = $existingTarget -match 'AntigravitySplash(V2)?\.exe$'
      $bakPath = Join-Path $backupDir ($t.name + '_Antigravity.lnk.bak')
      if (-not (Test-Path $bakPath) -and -not $isAlreadySplash) {
        Copy-Item -Path $t.path -Destination $bakPath -Force
        Write-Host ("Backed up original shortcut -> " + $bakPath)
      } elseif ($isAlreadySplash -and -not (Test-Path $bakPath)) {
        Write-Warning ("Skipped backup for " + $t.name + ": shortcut already points to splash executable.")
      }
      $origArgs = $sc.Arguments
      if ([string]::IsNullOrWhiteSpace($origArgs)) { $origArgs = '--remote-debugging-port=0' }
      $sc.TargetPath = $splashExe
      $sc.Arguments = $origArgs
      $sc.WorkingDirectory = $root
      if (Test-Path $agyExe) {
        $sc.IconLocation = "$agyExe,0"
      }
      $sc.Description = 'Antigravity (2K 165Hz Cinematic Startup)'
      $sc.Save()
      Write-Host ("Bound " + $t.name + " shortcut -> " + $splashExe)
    } else {
      Write-Host ("Shortcut not found (skipped): " + $t.path)
    }
  }
} finally {
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($wsh)
}

Write-Host 'Done! Clicking Antigravity now plays the 2K 165Hz startup animation and opens Antigravity seamlessly.'
