@echo off
title Neighbourly - reset a password
cd /d "%~dp0"
echo.
echo  Reset a Neighbourly password
echo  ----------------------------
set /p NB_EMAIL=  Email of the account: 
set /p NB_PASS=  New password (at least 6 characters): 
node server\reset-password.js "%NB_EMAIL%" "%NB_PASS%"
pause
