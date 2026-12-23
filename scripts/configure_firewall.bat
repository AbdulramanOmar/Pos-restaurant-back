@echo off
:: =============================================
:: Restaurant POS - Firewall Configuration
:: =============================================
:: Opens port 5000 to allow LAN access to the POS.
:: Must be run as Administrator.

echo ==========================================
echo  Restaurant POS - Firewall Setup
echo ==========================================

:: Check if running as administrator
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] This script must be run as Administrator.
    exit /b 1
)

:: Remove existing rule if any (to avoid duplicates on updates)
netsh advfirewall firewall delete rule name="Restaurant POS API" >nul 2>&1

:: Add the inbound rule for port 5000
echo [INFO] Opening port 5000 in Windows Firewall...
netsh advfirewall firewall add rule name="Restaurant POS API" dir=in action=allow protocol=TCP localport=5000 profile=any >nul 2>&1

if %errorlevel% neq 0 (
    echo [ERROR] Failed to configure Windows Firewall.
    exit /b 1
)

echo [SUCCESS] Inbound connection allowed on port 5000.
echo.
