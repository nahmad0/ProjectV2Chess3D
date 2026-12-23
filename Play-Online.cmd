@echo off
cd /d "%~dp0"
set PORT=4088
if not exist node_modules\ws\package.json call npm.cmd ci --omit=dev
if not exist node_modules\ws\package.json exit /b 1
echo Open http://localhost:4088/chess/ in your browser. Keep this window open.
node dist-server\server\index.js
pause
