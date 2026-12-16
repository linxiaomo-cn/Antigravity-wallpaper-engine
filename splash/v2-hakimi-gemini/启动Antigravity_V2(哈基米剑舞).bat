@echo off
setlocal
if exist "%~dp0AntigravitySplashV2.exe" (
  cd /d "%~dp0"
  start "" "%~dp0AntigravitySplashV2.exe" --remote-debugging-port=0 %*
) else if exist "%LOCALAPPDATA%\Programs\antigravity\Antigravity.exe" (
  start "" "%LOCALAPPDATA%\Programs\antigravity\Antigravity.exe" --remote-debugging-port=0 %*
) else (
  echo [AntigravitySplash V2] Executable not found. Run scripts\build.ps1 first.
  pause
)
