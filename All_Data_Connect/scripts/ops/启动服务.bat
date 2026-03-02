@echo off
chcp 65001 >nul
title 启动后端服务

cd /d "%~dp0..\.."
call "启动后端.bat"
exit /b %errorlevel%
