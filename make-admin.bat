@echo off
title Neighbourly - make someone an admin
cd /d "%~dp0"
echo.
set /p NB_EMAIL=  Email of the account to make admin: 
node server\make-admin.js "%NB_EMAIL%"
pause
