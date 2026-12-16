# Build native Win64 AntigravitySplash.exe with official Antigravity icon embedded
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$src = Join-Path $root 'src\host\Program.cs'
$outExe = Join-Path $root 'AntigravitySplash.exe'
$icoPath = Join-Path $root 'vendor\antigravity.ico'
$agyExe = "$env:LOCALAPPDATA\Programs\antigravity\Antigravity.exe"

if (-not (Test-Path $csc)) {
  throw "csc.exe not found at $csc"
}

# Extract official Antigravity icon if present
$iconArg = @()
if (Test-Path $agyExe) {
  Add-Type -AssemblyName System.Drawing
  $ico = [System.Drawing.Icon]::ExtractAssociatedIcon($agyExe)
  if ($ico) {
    $vendorDir = Split-Path -Parent $icoPath
    if (-not (Test-Path $vendorDir)) { New-Item -ItemType Directory -Force -Path $vendorDir | Out-Null }
    $fs = $null
    try {
      $fs = [System.IO.File]::Create($icoPath)
      $ico.Save($fs)
      $iconArg = @("/win32icon:$icoPath")
      Write-Host "Extracted official Antigravity icon -> $icoPath"
    } finally {
      if ($fs) { $fs.Dispose() }
      $ico.Dispose()
    }
  }
}

$wvCore = Join-Path $root 'Microsoft.Web.WebView2.Core.dll'
$wvWinForms = Join-Path $root 'Microsoft.Web.WebView2.WinForms.dll'
if (-not (Test-Path $wvCore) -or -not (Test-Path $wvWinForms)) {
  throw "WebView2 DLLs missing in $root"
}

$argsList = @(
  '/nologo',
  '/target:winexe',
  '/platform:x64',
  '/optimize+',
  "/out:$outExe",
  "/reference:System.dll",
  "/reference:System.Core.dll",
  "/reference:System.Drawing.dll",
  "/reference:System.Windows.Forms.dll",
  "/reference:System.Web.Extensions.dll",
  "/reference:$wvCore",
  "/reference:$wvWinForms"
) + $iconArg + @($src)

Write-Host "Compiling AntigravitySplash.exe (x64, .NET Framework 4.x)..."
& $csc @argsList
if ($LASTEXITCODE -ne 0) {
  throw "Compilation failed with exit code $LASTEXITCODE"
}

$info = Get-Item $outExe
Write-Host ("Build succeeded: " + $info.FullName + " (" + [math]::Round($info.Length / 1KB, 1) + " KB)")

# Configure Windows DirectX High-Performance GPU preference ONLY for AntigravitySplash.exe (never mutate global msedgewebview2.exe!)
try {
  $gpuReg = 'HKCU:\Software\Microsoft\DirectX\UserGpuPreferences'
  if (-not (Test-Path $gpuReg)) { New-Item -Path $gpuReg -Force | Out-Null }
  Set-ItemProperty -Path $gpuReg -Name $outExe -Value 'GpuPreference=2;' -Force
  Write-Host ("Configured High-Performance GPU preference for: " + $outExe)
} catch {
  Write-Warning ("Could not set DirectX UserGpuPreferences: " + $_.Exception.Message)
}
