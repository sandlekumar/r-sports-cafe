@echo off
title R Sports Cafe - Local Preview
echo ==============================================
echo   R SPORTS CAFE - STARTING LOCAL TEST SERVERS
echo ==============================================
cd /d "%~dp0"

echo Opening browser in 2 seconds...
start "" http://localhost:5173
start "" http://localhost:3001/admin/

node cafe/dev.js
pause
