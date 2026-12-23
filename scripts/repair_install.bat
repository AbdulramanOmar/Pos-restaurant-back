@echo off
:: =============================================
:: Restaurant POS - Repair Installation
:: =============================================
:: Run as Administrator to fix password desync,
:: missing .env, or service issues on existing installs.

call "%~dp0install_constants.bat"

echo ==========================================
echo  Restaurant POS - Repair Installation
echo ==========================================
echo  This will:
echo    1. Ensure PostgreSQL Windows service exists
echo    2. Sync production .env credentials
echo    3. Force-sync database user password
echo    4. Run pending migrations
echo    5. Reinstall/restart the API service and verify
echo ==========================================
echo.

:: Check admin
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] This script must be run as Administrator.
    pause
    exit /b 1
)

:: Step 1: Ensure PostgreSQL service
echo [STEP 1/5] Ensuring PostgreSQL Windows service...
call "%~dp0ensure_postgresql.bat"
if %errorlevel% neq 0 (
    echo [ERROR] PostgreSQL service setup failed.
    echo [ERROR] If PostgreSQL is not installed, re-run Setup.exe.
    pause
    exit /b 1
)

:: Step 2: Sync .env
echo.
echo [STEP 2/5] Syncing production .env...
call "%~dp0create_env.bat"
if %errorlevel% neq 0 (
    echo [ERROR] Failed to create/sync .env
    pause
    exit /b 1
)

:: Step 3: Fix database
echo.
echo [STEP 3/5] Repairing database credentials...
call "%~dp0setup_database.bat"
if %errorlevel% neq 0 (
    echo [ERROR] Database repair failed.
    pause
    exit /b 1
)

:: Step 4: Reinstall API service
echo.
echo [STEP 4/5] Reinstalling API Windows service...
call "%~dp0install_service.bat"
if %errorlevel% neq 0 (
    echo [ERROR] API service installation failed.
    pause
    exit /b 1
)

:: Step 5: Verify
echo.
echo [STEP 5/5] Verifying installation...
call "%~dp0verify_install.bat"
set VERIFY_RESULT=%errorlevel%

echo.
if %VERIFY_RESULT% equ 0 (
    echo [SUCCESS] Repair completed! Restaurant POS should be working now.
) else (
    echo [FAIL] Repair completed but verification failed.
    echo        Check: %DATA_DIR%\logs\service-error.log
)
echo.
pause
exit /b %VERIFY_RESULT%
