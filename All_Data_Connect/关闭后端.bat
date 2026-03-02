@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul
title 一键关闭后端

cd /d "%~dp0"
set "PORT=3000"

echo.
echo ========================================
echo   一键关闭后端
echo ========================================
echo.

set "PID="
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
    set "PID=%%P"
    goto :found
)

:found
if defined PID (
    echo [信息] 找到端口 %PORT% 对应进程 PID: !PID!
    taskkill /F /PID !PID! >nul 2>&1
    if !errorlevel! equ 0 (
        echo [成功] 后端服务已关闭。
        exit /b 0
    ) else (
        echo [错误] 关闭失败，可能需要管理员权限。
        exit /b 1
    )
) else (
    echo [信息] 未检测到端口 %PORT% 的监听进程。
    exit /b 0
)
