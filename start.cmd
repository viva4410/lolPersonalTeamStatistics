@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Please install Node.js 24 or later. & pause & exit /b 1)
if not exist .env (
  node -e "fetch('http://127.0.0.1:4317/').then(function(r){return r.text()}).then(function(t){process.exit(t.includes('app.js')?0:1)}).catch(function(){process.exit(1)})"
  if not errorlevel 1 (
    start "" "http://127.0.0.1:4317/"
    exit /b 0
  )
  start "" "http://127.0.0.1:4317/"
)
node --env-file-if-exists=.env server.mjs
pause
