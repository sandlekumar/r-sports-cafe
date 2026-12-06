@echo off
echo ==============================================
echo   R SPORTS CAFE - DOMAIN HTTPS SSL SETUP
echo ==============================================
cd /d "%~dp0"
node cafe/scripts/setup-ssl.mjs
echo.
if "%1"=="" pause

