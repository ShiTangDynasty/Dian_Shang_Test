@echo off
chcp 65001 >nul
title 后端服务管理

cd /d "%~dp0..\.."

:menu
cls
echo.
echo ========================================
echo   后端服务管理
echo ========================================
echo.
echo 请选择操作:
echo   [1] 启动服务
echo   [2] 关闭服务
echo   [3] 重启服务
echo   [4] 查看状态
echo   [0] 退出
echo.

set /p choice=请输入选项:

if "%choice%"=="1" goto start
if "%choice%"=="2" goto stop
if "%choice%"=="3" goto restart
if "%choice%"=="4" goto status
if "%choice%"=="0" goto end
goto menu

:start
echo.
call "启动后端.bat"
pause
goto menu

:stop
echo.
call "关闭后端.bat"
pause
goto menu

:restart
echo.
call "关闭后端.bat"
timeout /t 2 /nobreak >nul
call "启动后端.bat"
pause
goto menu

:status
echo.
echo ========================================
echo   服务状态
echo ========================================
echo.

set PID=
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000" ^| findstr "LISTENING"') do (
    set PID=%%a
    goto :status_found
)

:status_found
if defined PID (
    echo 状态: 运行中
    echo 进程ID: %PID%
) else (
    echo 状态: 未运行
)

echo.
echo ========================================
pause
goto menu

:end
echo.
echo 退出
exit /b 0
