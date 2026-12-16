@echo off
title Smart Committee - Get latest code
cd /d "%~dp0"
echo Getting the latest code from GitHub...
git pull
echo.
if %errorlevel%==0 (echo DONE! Your computer now has the latest code.) else (echo Something went wrong. Send Claude a screenshot of this window.)
echo.
pause
