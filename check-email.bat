@echo off
title R Sports Cafe - Email Diagnostics
echo ==============================================
echo   R SPORTS CAFE - CHECK EMAIL SYSTEM
echo ==============================================
cd /d "%~dp0"
node cafe/scripts/test-email.mjs | powershell -Command "$input | Tee-Object -FilePath email-diagnostic-result.txt"
echo ==============================================
echo Results saved to: email-diagnostic-result.txt
echo ==============================================
pause
