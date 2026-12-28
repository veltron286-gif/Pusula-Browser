@echo off
cd /d "%~dp0"
call npm install || goto son
call npm run exe || goto son
explorer dist
:son
pause
