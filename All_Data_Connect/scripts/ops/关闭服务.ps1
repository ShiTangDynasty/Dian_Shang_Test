# Stop backend service by port
# Usage: powershell -ExecutionPolicy Bypass -File 关闭服务.ps1

$ErrorActionPreference = 'Stop'

$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Resolve-Path (Join-Path $scriptPath "..\..")
Set-Location $projectRoot

$port = 3000

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Stop Backend Service" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$connections = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
if (-not $connections) {
    Write-Host "[INFO] No listening process found on port $port." -ForegroundColor Yellow
    exit 0
}

$pids = $connections | Select-Object -ExpandProperty OwningProcess -Unique
$closed = @()
$failed = @()

foreach ($pid in $pids) {
    try {
        Stop-Process -Id $pid -Force -ErrorAction Stop
        $closed += $pid
    } catch {
        $failed += $pid
    }
}

if ($closed.Count -gt 0) {
    Write-Host "[OK] Closed PID(s): $($closed -join ', ')" -ForegroundColor Green
}

if ($failed.Count -gt 0) {
    Write-Host "[ERROR] Failed to close PID(s): $($failed -join ', ')" -ForegroundColor Red
    exit 1
}

exit 0
