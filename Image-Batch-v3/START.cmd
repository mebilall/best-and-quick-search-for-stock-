@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Please install Node.js 24 from https://nodejs.org/ first. & pause & exit /b 1)
node dev.mjs
if errorlevel 1 pause
