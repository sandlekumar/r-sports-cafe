@echo off
echo ==============================================
echo   R SPORTS CAFE - BUILD & HOST TO VPS
echo ==============================================
cd /d "%~dp0cafe"
echo 1. Building Vite production bundle...
call npm run build
if %errorlevel% neq 0 (
  echo [ERROR] Vite build failed!
  if "%1"=="" pause
  exit /b %errorlevel%
)
cd /d "%~dp0"
echo 2. Uploading to Hostinger VPS (201.18.205.150) & Restarting Services...
node cafe/scripts/pack-and-deploy.mjs
echo ==============================================
echo   Deployment finished successfully!
echo ==============================================
if "%1"=="" pause

