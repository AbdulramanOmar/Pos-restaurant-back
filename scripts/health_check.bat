@echo off
:: =============================================
:: Restaurant POS - Health Check
:: =============================================
:: Verifies PostgreSQL, database auth, and API.

call "%~dp0install_constants.bat"

set LOG_FILE=%DATA_DIR%\logs\service-error.log

echo ==========================================
echo  Restaurant POS - System Health Check
echo ==========================================
echo.
echo  Expected in services.msc:
echo    "Restaurant POS - API Server"  (internal: RestaurantPOS_API)
echo    "postgresql-x64-17"            (PostgreSQL - optional)
echo.

:: 1. Check PostgreSQL service exists and is running
echo [1/6] PostgreSQL Service...
call "%~dp0detect_pg_service.bat"
if %errorlevel% neq 0 (
    echo       [FAIL] NOT FOUND in Windows Services
    echo       [FIX]  Run repair_install.bat as Administrator
    set HAS_ERROR=1
    goto :check_api_service
)

sc query %PG_SERVICE_NAME% | findstr /i "RUNNING" >nul 2>&1
if %errorlevel% equ 0 (
    echo       [OK] %PG_SERVICE_NAME% is Running
) else (
    echo       [FAIL] %PG_SERVICE_NAME% exists but is Stopped
    set HAS_ERROR=1
)

:check_api_service
:: 2. Check API service exists and is running
echo [2/6] API Service (%SERVICE_NAME%)...
sc query %SERVICE_NAME% >nul 2>&1
if %errorlevel% neq 0 (
    echo       [FAIL] NOT FOUND in services.msc
    echo       [FIX]  Run install_api_service.bat as Administrator
    set HAS_ERROR=1
    goto :check_superuser
)

sc query %SERVICE_NAME% | findstr /i "RUNNING" >nul 2>&1
if %errorlevel% equ 0 (
    echo       [OK] %SERVICE_NAME% is Running
) else (
    echo       [WARN] %SERVICE_NAME% exists but is Stopped
    set HAS_ERROR=1
)

:check_superuser
:: 3. Check superuser connectivity
echo [3/6] PostgreSQL Superuser...
if exist "%PG_BIN%\psql.exe" (
    set PGPASSWORD=%PG_SUPER_PASSWORD%
    "%PG_BIN%\psql" -h 127.0.0.1 -U %PG_SUPER_USER% -p %PG_PORT% -d %DB_NAME% -c "SELECT 1" >nul 2>&1
    if %errorlevel% equ 0 (
        echo       [OK] Connected as %PG_SUPER_USER%
    ) else (
        echo       [FAIL] Cannot connect as %PG_SUPER_USER%
        set HAS_ERROR=1
    )
) else (
    echo       [FAIL] psql.exe not found at %PG_BIN%
    set HAS_ERROR=1
)

:: 4. Check application user auth
echo [4/6] Application User (%DB_APP_USER%)...
if exist "%PG_BIN%\psql.exe" (
    set PGPASSWORD=%DB_APP_PASSWORD%
    "%PG_BIN%\psql" -h 127.0.0.1 -U %DB_APP_USER% -p %PG_PORT% -d %DB_NAME% -c "SELECT 1" >nul 2>&1
    if %errorlevel% equ 0 (
        echo       [OK] Authenticated successfully
    ) else (
        echo       [FAIL] Password desync detected!
        echo       [FIX]  Run repair_install.bat as Administrator
        set HAS_ERROR=1
    )
) else (
    echo       [SKIP] psql not available
)

:: 5. Check production .env
echo [5/6] Production Config...
if exist "%DATA_DIR%\config\.env" (
    echo       [OK] .env exists at %DATA_DIR%\config
) else (
    echo       [FAIL] .env missing — run create_env.bat
    set HAS_ERROR=1
)

:: 6. Check API HTTP
echo [6/6] API HTTP (port %API_PORT%)...
powershell -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:%API_PORT%/health' -UseBasicParsing -TimeoutSec 5; if ($r.StatusCode -eq 200) { Write-Host '      [OK] HTTP /health returned 200' } else { Write-Host '      [FAIL] HTTP error' } } catch { Write-Host '      [FAIL] Not reachable' }" 2>nul

echo.
if defined HAS_ERROR (
    echo [WARN] Problems detected.
    echo.
    echo  Quick fix: Right-click repair_install.bat ^> Run as Administrator
    echo  Logs:     %LOG_FILE%
    if exist "%LOG_FILE%" (
        echo.
        echo --- Last 5 lines of service-error.log ---
        powershell -Command "Get-Content '%LOG_FILE%' -Tail 5"
        echo -----------------------------------------
    )
) else (
    echo [SUCCESS] All services are healthy and running!
)
echo.
pause
