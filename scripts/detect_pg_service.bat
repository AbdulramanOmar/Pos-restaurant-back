@echo off
:: =============================================
:: Restaurant POS - Detect PostgreSQL Service
:: =============================================
:: Sets PG_SERVICE_NAME if a postgresql Windows service exists.
:: Exit 0 = found, Exit 1 = not found

sc query postgresql-x64-17 >nul 2>&1
if %errorlevel% equ 0 (
    set "PG_SERVICE_NAME=postgresql-x64-17"
    exit /b 0
)

for /f "usebackq delims=" %%S in (`powershell -NoProfile -Command "$s = Get-Service -ErrorAction SilentlyContinue | Where-Object { $_.Name -like 'postgresql*' } | Select-Object -First 1 -ExpandProperty Name; if ($s) { Write-Output $s }"`) do (
    set "PG_SERVICE_NAME=%%S"
    exit /b 0
)

exit /b 1
