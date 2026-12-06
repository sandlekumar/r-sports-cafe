@echo off
title Stop Local Servers
echo ==============================================
echo   STOPPING ALL LOCAL PREVIEW SERVERS
echo ==============================================
taskkill /f /im node.exe 2>nul
echo.
echo All local Node development servers have been stopped!
echo ==============================================
pause

