# Build independent V2 native Win64 AntigravitySplashV2.exe (leaving V1 completely untouched!)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $csc)) { throw "C# compiler not found: $csc" }
$src = Join-Path $root 'src\host\Program.cs'
$outExe = Join-Path $root 'AntigravitySplashV2.exe'
$icoPath = Join-Path $root 'vendor\antigravity.ico'

$iconArg = @()
if (Test-Path $icoPath) {
  $iconArg = @("/win32icon:$icoPath")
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
  '/reference:System.dll',
  '/reference:System.Core.dll',
  '/reference:System.Drawing.dll',
  '/reference:System.Windows.Forms.dll',
  '/reference:System.Web.Extensions.dll',
  "/reference:$wvCore",
  "/reference:$wvWinForms"
) + $iconArg + @($src)

Write-Host 'Compiling AntigravitySplashV2.exe (x64, 15s Hakimi-Gemini Edition)...'
& $csc @argsList
if ($LASTEXITCODE -ne 0) { throw "Compilation failed: $LASTEXITCODE" }

$info = Get-Item $outExe
Write-Host ("Build succeeded: " + $info.FullName + " (" + [math]::Round($info.Length / 1KB, 1) + " KB)")

# Configure DirectX High-Performance GPU preference for AntigravitySplashV2.exe (RTX 3080 Ti!)
try {
  $gpuReg = 'HKCU:\Software\Microsoft\DirectX\UserGpuPreferences'
  if (-not (Test-Path $gpuReg)) { New-Item -Path $gpuReg -Force | Out-Null }
  Set-ItemProperty -Path $gpuReg -Name $outExe -Value 'GpuPreference=2;' -Force
  Write-Host ("Configured High-Performance GPU preference for: " + $outExe)
} catch {
  Write-Warning ("Could not set DirectX UserGpuPreferences: " + $_.Exception.Message)
}
