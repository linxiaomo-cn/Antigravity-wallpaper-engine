@echo off
setlocal
if exist "%~dp0AntigravitySplashV2.exe" (
  cd /d "%~dp0"
  start "" "%~dp0AntigravitySplashV2.exe" --preview --fps %*
) else (
  echo [AntigravitySplash V2] Executable not found. Run scripts\build.ps1 first.
  pause
)
