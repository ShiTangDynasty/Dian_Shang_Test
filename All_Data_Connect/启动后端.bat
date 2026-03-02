@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul
title 一键启动后端

cd /d "%~dp0"
set "PORT=3000"
set "LOG_DIR=logs"
set "LOG_FILE=%LOG_DIR%\backend.log"

echo.
echo ========================================
echo   一键启动后端
echo ========================================
echo.

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js，请先安装。
    exit /b 1
)

where npm >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未检测到 npm。
    exit /b 1
)

if not exist "node_modules" (
    echo [信息] 未检测到 node_modules，正在安装依赖...
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 依赖安装失败。
        exit /b 1
    )
)

if not exist ".env" (
    echo [警告] 未找到 .env，请先完成配置后再启动。
    exit /b 1
)

set "RUNNING_PID="
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
    set "RUNNING_PID=%%P"
    goto :already_running_checked
)

:already_running_checked
if defined RUNNING_PID (
    echo [信息] 检测到端口 %PORT% 已在监听，PID: !RUNNING_PID!
    echo [提示] 服务可能已在运行，无需重复启动。
    exit /b 0
)

if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"

echo [信息] 正在后台启动服务...
start "All_Data_Connect Backend" /min cmd /c "cd /d ""%~dp0"" && npm start >> ""%LOG_FILE%"" 2>&1"

timeout /t 2 /nobreak >nul

set "NEW_PID="
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
    set "NEW_PID=%%P"
    goto :startup_checked
)

:startup_checked
if defined NEW_PID (
    echo [成功] 后端已启动，端口 %PORT%，PID: !NEW_PID!
    echo [日志] %~dp0%LOG_FILE%
    exit /b 0
) else (
    echo [错误] 启动失败，请检查日志: %~dp0%LOG_FILE%
    exit /b 1
)
