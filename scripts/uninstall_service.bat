@echo off
:: =============================================
:: Restaurant POS - Service Uninstallation Script
:: =============================================
:: This script must be run as Administrator
:: It is called by the uninstaller

pushd "%~dp0..\..\"
set ROOT_DIR=%CD%
popd

set NSSM=%ROOT_DIR%\tools\nssm.exe
set SERVICE_NAME=RestaurantPOS_API

echo ==========================================
echo  Restaurant POS - Service Uninstall
echo ==========================================

:: Check if running as administrator
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] This script must be run as Administrator.
    exit /b 1
)

:: Check if service exists
"%NSSM%" status %SERVICE_NAME% >nul 2>&1
if %errorlevel% neq 0 (
    echo [INFO] Service does not exist. Nothing to uninstall.
    exit /b 0
)

:: Stop the service
echo [INFO] Stopping Windows service...
"%NSSM%" stop %SERVICE_NAME% >nul 2>&1
timeout /t 3 /nobreak >nul

:: Remove the service
echo [INFO] Removing Windows service...
"%NSSM%" remove %SERVICE_NAME% confirm
if %errorlevel% neq 0 (
    echo [ERROR] Failed to remove service.
    exit /b 1
)

echo.
echo ==========================================
echo [SUCCESS] Service uninstalled successfully!
echo ==========================================
