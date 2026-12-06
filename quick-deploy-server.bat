@echo off
title R Sports Cafe - Quick Server Deploy
echo ==============================================
echo   R SPORTS CAFE - QUICK SERVER UPDATE & TEST
echo ==============================================
cd /d "%~dp0"
node cafe/scripts/deploy-server-only.mjs
echo ==============================================
pause

