@echo off
setlocal
if exist "%~dp0v1-classic\AntigravitySplash.exe" (
  cd /d "%~dp0v1-classic"
  start "" "%~dp0v1-classic\AntigravitySplash.exe" --remote-debugging-port=0 %*
) else if exist "%LOCALAPPDATA%\Programs\antigravity\Antigravity.exe" (
  start "" "%LOCALAPPDATA%\Programs\antigravity\Antigravity.exe" --remote-debugging-port=0 %*
) else (
  echo [AntigravitySplash V1] Executable not found. Run splash\v1-classic\scripts\build.ps1 first.
  pause
)
