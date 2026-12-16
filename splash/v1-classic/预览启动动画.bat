@echo off
setlocal
if exist "%~dp0AntigravitySplash.exe" (
  cd /d "%~dp0"
  start "" "%~dp0AntigravitySplash.exe" --preview --fps %*
) else (
  echo [AntigravitySplash] Executable not found. Run scripts\build.ps1 first.
  pause
)
