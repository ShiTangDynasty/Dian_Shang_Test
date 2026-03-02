# Backend service manager
# Usage:
# powershell -ExecutionPolicy Bypass -File 服务管理.ps1 start
# powershell -ExecutionPolicy Bypass -File 服务管理.ps1 stop
# powershell -ExecutionPolicy Bypass -File 服务管理.ps1 restart
# powershell -ExecutionPolicy Bypass -File 服务管理.ps1 status

param(
    [Parameter(Position = 0)]
    [ValidateSet("start", "stop", "restart", "status", "")]
    [string]$Action = ""
)

$ErrorActionPreference = 'Stop'
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path

function Get-ServiceStatus {
    $conn = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($conn) {
        return @{ Running = $true; PID = $conn.OwningProcess }
    }
    return @{ Running = $false; PID = $null }
}

function Start-ServiceCmd {
    & (Join-Path $scriptPath "启动服务.ps1")
    return $LASTEXITCODE
}

function Stop-ServiceCmd {
    & (Join-Path $scriptPath "关闭服务.ps1")
    return $LASTEXITCODE
}

function Show-Status {
    $status = Get-ServiceStatus
    Write-Host "`n========================================" -ForegroundColor Cyan
    Write-Host "  Service Status" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan

    if ($status.Running) {
        Write-Host "Status: Running" -ForegroundColor Green
        Write-Host "PID: $($status.PID)" -ForegroundColor Cyan
        try {
            $resp = Invoke-WebRequest -Uri "http://localhost:3000/health" -UseBasicParsing -TimeoutSec 3
            Write-Host "Health: OK" -ForegroundColor Green
            Write-Host "Response: $($resp.Content)" -ForegroundColor Gray
        } catch {
            Write-Host "Health: Failed" -ForegroundColor Red
        }
    } else {
        Write-Host "Status: Stopped" -ForegroundColor Yellow
    }

    Write-Host "========================================" -ForegroundColor Cyan
}

function Show-Menu {
    Write-Host "`n========================================" -ForegroundColor Cyan
    Write-Host "  Backend Service Manager" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "[1] Start" -ForegroundColor Green
    Write-Host "[2] Stop" -ForegroundColor Red
    Write-Host "[3] Restart" -ForegroundColor Yellow
    Write-Host "[4] Status" -ForegroundColor Cyan
    Write-Host "[0] Exit" -ForegroundColor Gray
}

if ($Action -eq "") {
    do {
        Show-Menu
        $choice = Read-Host "Select"
        switch ($choice) {
            "1" { [void](Start-ServiceCmd) }
            "2" { [void](Stop-ServiceCmd) }
            "3" { [void](Stop-ServiceCmd); Start-Sleep -Seconds 1; [void](Start-ServiceCmd) }
            "4" { Show-Status }
            "0" { Write-Host "Exit" -ForegroundColor Gray; break }
            default { Write-Host "Invalid option" -ForegroundColor Red }
        }
    } while ($choice -ne "0")
} else {
    switch ($Action) {
        "start" { exit (Start-ServiceCmd) }
        "stop" { exit (Stop-ServiceCmd) }
        "restart" {
            [void](Stop-ServiceCmd)
            Start-Sleep -Seconds 1
            exit (Start-ServiceCmd)
        }
        "status" { Show-Status; exit 0 }
    }
}
