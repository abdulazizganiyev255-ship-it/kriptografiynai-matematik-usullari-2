# PrimeGuard v2.1 — React + FastAPI (port 8000 + 5173) bir klikli ishga tushirish skripti
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot

Write-Host "[1/3] Python kutubxonalarini tekshirish (web-requirements.txt)..." -ForegroundColor Cyan
python -m pip install -q -r web-requirements.txt

Write-Host "[2/3] FastAPI backendni 8000-portda yangi oynada ishga tushirish..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location -LiteralPath '$PSScriptRoot'; python -m uvicorn api.main:app --reload --port 8000"
)

Write-Host "[3/3] React/Vite frontendni 5173-portda ishga tushirish..." -ForegroundColor Green
Set-Location -LiteralPath (Join-Path $PSScriptRoot "frontend")
if (-not (Test-Path "node_modules")) {
    npm.cmd install
}
Write-Host "Brauzerda oching: http://127.0.0.1:5173" -ForegroundColor Green
npm.cmd run dev
