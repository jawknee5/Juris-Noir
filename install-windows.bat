@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo ============================================================
echo   JURIS NOIR: PRO SE TRIAL SIMULATION - Windows Setup Wizard
echo ============================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [!] Node.js was not found on your system.
  where winget >nul 2>nul
  if not errorlevel 1 (
    echo Attempting to install Node.js LTS via winget...
    winget install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements
  ) else (
    echo Please install Node.js LTS from https://nodejs.org/en/download and re-run this installer.
    pause
    exit /b 1
  )
)

echo [1/3] Installing dependencies...
call npm install --legacy-peer-deps
if errorlevel 1 (
  echo [!] npm install failed. Please check your internet connection and Node.js installation.
  pause
  exit /b 1
)

echo.
echo [2/3] Building production bundle...
call .\node_modules\.bin\vite.cmd build
if errorlevel 1 (
  echo [!] Production build failed.
  pause
  exit /b 1
)

echo.
echo [3/3] Creating Desktop shortcut...
set "REPO_DIR=%~dp0"
if "%REPO_DIR:~-1%"=="\" set "REPO_DIR=%REPO_DIR:~0,-1%"
set "SHORTCUT_PATH=%USERPROFILE%\Desktop\Juris Noir.lnk"
set "TARGET_BAT=%REPO_DIR%\launch-windows.bat"

powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('%SHORTCUT_PATH%'); $s.TargetPath = '%TARGET_BAT%'; $s.WorkingDirectory = '%REPO_DIR%'; $s.Description = 'Launch Juris Noir: Pro Se Trial Simulation'; $s.Save()"

echo.
echo Setup complete! Desktop shortcut created at:
echo   %SHORTCUT_PATH%
echo.
set /p LAUNCH_NOW="Launch Juris Noir now? (Y/N): "
if /i "%LAUNCH_NOW%"=="Y" start "" "%TARGET_BAT%"
pause
