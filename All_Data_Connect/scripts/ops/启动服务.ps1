# Start backend service (background)
# Usage: powershell -ExecutionPolicy Bypass -File 启动服务.ps1

$ErrorActionPreference = 'Stop'

$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Resolve-Path (Join-Path $scriptPath "..\..")
Set-Location $projectRoot

$port = 3000
$logDir = Join-Path $projectRoot "logs"
$logFile = Join-Path $logDir "backend.log"

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Start Backend Service" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

function Test-CommandExists([string]$name) {
    return [bool](Get-Command $name -ErrorAction SilentlyContinue)
}

if (-not (Test-CommandExists "node")) {
    Write-Host "[ERROR] Node.js is not installed." -ForegroundColor Red
    exit 1
}

if (-not (Test-CommandExists "npm")) {
    Write-Host "[ERROR] npm is not installed." -ForegroundColor Red
    exit 1
}

if (-not (Test-Path (Join-Path $projectRoot "node_modules"))) {
    Write-Host "[INFO] node_modules not found. Installing dependencies..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] npm install failed." -ForegroundColor Red
        exit 1
    }
}

if (-not (Test-Path (Join-Path $projectRoot ".env"))) {
    Write-Host "[WARN] .env not found. Please create it first." -ForegroundColor Yellow
    exit 1
}

$existing = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -First 1
if ($existing) {
    Write-Host "[INFO] Port $port is already listening (PID: $($existing.OwningProcess))." -ForegroundColor Yellow
    Write-Host "[INFO] Service might already be running." -ForegroundColor Yellow
    exit 0
}

if (-not (Test-Path $logDir)) {
    New-Item -ItemType Directory -Path $logDir | Out-Null
}

Write-Host "[INFO] Starting backend in background..." -ForegroundColor Cyan
$cmd = "cd /d `"$projectRoot`" && npm start >> `"$logFile`" 2>&1"
$proc = Start-Process -FilePath "cmd.exe" -ArgumentList '/c', $cmd -WindowStyle Minimized -PassThru

Start-Sleep -Seconds 2
$started = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -First 1
if ($started) {
    Write-Host "[OK] Backend started. Port: $port, PID: $($started.OwningProcess)" -ForegroundColor Green
    Write-Host "[LOG] $logFile" -ForegroundColor Gray
    exit 0
}

Write-Host "[ERROR] Startup check failed. See log: $logFile" -ForegroundColor Red
if ($proc -and -not $proc.HasExited) {
    Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
}
exit 1
