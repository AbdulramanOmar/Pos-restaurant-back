@echo off
:: =============================================
:: Restaurant POS - Service Restart Script
:: =============================================

call "%~dp0install_constants.bat"

pushd "%~dp0..\..\"
set ROOT_DIR=%CD%
popd

set NSSM=%ROOT_DIR%\tools\nssm.exe

echo ==========================================
echo  Restaurant POS - Service Restart
echo ==========================================

:: Check if running as administrator
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] This script must be run as Administrator.
    exit /b 1
)

echo [INFO] Restarting Windows service...
"%NSSM%" restart %SERVICE_NAME%
if %errorlevel% neq 0 (
    echo [ERROR] Failed to restart service.
    exit /b 1
)

echo.
echo [SUCCESS] Service restarted successfully!
