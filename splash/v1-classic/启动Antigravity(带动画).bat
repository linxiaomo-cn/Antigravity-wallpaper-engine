@echo off
setlocal
if exist "%~dp0AntigravitySplash.exe" (
  cd /d "%~dp0"
  start "" "%~dp0AntigravitySplash.exe" --remote-debugging-port=0 %*
) else if exist "%LOCALAPPDATA%\Programs\antigravity\Antigravity.exe" (
  start "" "%LOCALAPPDATA%\Programs\antigravity\Antigravity.exe" --remote-debugging-port=0 %*
) else (
  echo [AntigravitySplash] Executable not found. Run scripts\build.ps1 first.
  pause
)
