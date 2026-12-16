# Restore original Antigravity Desktop & Start Menu shortcuts from backup
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$backupDir = Join-Path $root 'backup_shortcuts'

$desktopDir = [Environment]::GetFolderPath('Desktop')
$targets = @(
  @{ name = 'Desktop'; path = (Join-Path $desktopDir 'Antigravity.lnk') },
  @{ name = 'StartMenu'; path = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Antigravity.lnk" }
)

foreach ($t in $targets) {
  $bakPath = Join-Path $backupDir ($t.name + '_Antigravity.lnk.bak')
  if (Test-Path $bakPath) {
    $destDir = Split-Path -Parent $t.path
    if (-not (Test-Path $destDir)) { New-Item -ItemType Directory -Force -Path $destDir | Out-Null }
    Copy-Item -Path $bakPath -Destination $t.path -Force
    Write-Host ("Restored original " + $t.name + " shortcut -> " + $t.path)
  } else {
    Write-Host ("No backup found for " + $t.name + " (already original).")
  }
}
