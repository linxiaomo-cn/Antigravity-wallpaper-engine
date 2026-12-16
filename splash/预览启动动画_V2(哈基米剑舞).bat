@echo off
setlocal
if exist "%~dp0v2-hakimi-gemini\AntigravitySplashV2.exe" (
  cd /d "%~dp0v2-hakimi-gemini"
  start "" "%~dp0v2-hakimi-gemini\AntigravitySplashV2.exe" --preview --fps %*
) else (
  echo [AntigravitySplash V2] Executable not found. Run splash\v2-hakimi-gemini\scripts\build.ps1 first.
  pause
)
