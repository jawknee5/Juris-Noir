@echo off
cd /d "%~dp0"
echo Starting Juris Noir on http://localhost:3000 ...
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000"
set NODE_ENV=production
call .\node_modules\.bin\tsx.cmd server.ts
pause
