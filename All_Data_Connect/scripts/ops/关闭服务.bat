@echo off
chcp 65001 >nul
title 关闭后端服务

cd /d "%~dp0..\.."
call "关闭后端.bat"
exit /b %errorlevel%
