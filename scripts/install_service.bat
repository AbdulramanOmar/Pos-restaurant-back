@echo off
setlocal EnableDelayedExpansion
:: =============================================
:: Restaurant POS - Service Installation Script
:: =============================================
:: Registers RestaurantPOS_API as a Windows service via NSSM.
:: Must be run as Administrator.

call "%~dp0install_constants.bat"

:: Resolve absolute paths (reliable even when called from Setup.exe)
for %%I in ("%~dp0..\..") do set "ROOT_DIR=%%~fI"
for %%I in ("%~dp0..")   do set "APP_DIR=%%~fI"

set "NSSM=%ROOT_DIR%\tools\nssm.exe"
set "NODE_EXE=%ROOT_DIR%\node.exe"
set "SERVER_JS=%APP_DIR%\src\server.js"
set "INSTALL_LOG=%DATA_DIR%\logs\install_service.log"

:: Ensure log directory exists
if not exist "%DATA_DIR%\logs" mkdir "%DATA_DIR%\logs" 2>nul

echo ========================================== > "%INSTALL_LOG%"
echo  Restaurant POS - Service Installation     >> "%INSTALL_LOG%"
echo  %DATE% %TIME%                             >> "%INSTALL_LOG%"
echo ========================================== >> "%INSTALL_LOG%"
echo ROOT_DIR : %ROOT_DIR%  >> "%INSTALL_LOG%"
echo APP_DIR  : %APP_DIR%   >> "%INSTALL_LOG%"
echo NODE_EXE : %NODE_EXE%  >> "%INSTALL_LOG%"
echo SERVER   : %SERVER_JS% >> "%INSTALL_LOG%"
echo NSSM     : %NSSM%     >> "%INSTALL_LOG%"

echo ==========================================
echo  Restaurant POS - Service Installation
echo ==========================================

:: --- Pre-flight checks ---
net session >nul 2>&1
if !errorlevel! neq 0 (
    echo [ERROR] Must run as Administrator. >> "%INSTALL_LOG%"
    echo [ERROR] This script must be run as Administrator.
    exit /b 1
)

if not exist "%NODE_EXE%" (
    echo [ERROR] node.exe not found: %NODE_EXE% >> "%INSTALL_LOG%"
    echo [ERROR] node.exe not found at: %NODE_EXE%
    exit /b 1
)

if not exist "%NSSM%" (
    echo [ERROR] nssm.exe not found: %NSSM% >> "%INSTALL_LOG%"
    echo [ERROR] nssm.exe not found at: %NSSM%
    exit /b 1
)

if not exist "%SERVER_JS%" (
    echo [ERROR] server.js not found: %SERVER_JS% >> "%INSTALL_LOG%"
    echo [ERROR] server.js not found at: %SERVER_JS%
    exit /b 1
)

if not exist "%DATA_DIR%\config\.env" (
    echo [ERROR] .env not found — run create_env.bat first. >> "%INSTALL_LOG%"
    echo [ERROR] Production .env not found at: %DATA_DIR%\config\.env
    echo [ERROR] Run create_env.bat first.
    exit /b 1
)

echo [OK] All pre-flight checks passed. >> "%INSTALL_LOG%"
echo [OK] Pre-flight checks passed.

:: --- Remove existing service if present ---
sc query %SERVICE_NAME% >nul 2>&1
if !errorlevel! equ 0 (
    echo [INFO] Removing existing service... >> "%INSTALL_LOG%"
    echo [INFO] Removing existing service '%SERVICE_NAME%'...
    "%NSSM%" stop %SERVICE_NAME% >nul 2>&1
    timeout /t 2 /nobreak >nul
    "%NSSM%" remove %SERVICE_NAME% confirm >nul 2>&1
    timeout /t 2 /nobreak >nul
)

:: --- Install service via NSSM ---
echo [INFO] Installing Windows service... >> "%INSTALL_LOG%"
echo [INFO] Installing Windows service '%SERVICE_NAME%'...

"%NSSM%" install %SERVICE_NAME% "%NODE_EXE%"
if !errorlevel! neq 0 (
    echo [ERROR] nssm install failed with code !errorlevel! >> "%INSTALL_LOG%"
    echo [ERROR] NSSM install failed.
    exit /b 1
)

"%NSSM%" set %SERVICE_NAME% AppDirectory "%APP_DIR%"
"%NSSM%" set %SERVICE_NAME% AppParameters "src\server.js"
"%NSSM%" set %SERVICE_NAME% DisplayName "Restaurant POS - API Server"
"%NSSM%" set %SERVICE_NAME% Description "Restaurant Point of Sale API Server"
"%NSSM%" set %SERVICE_NAME% ObjectName LocalSystem
"%NSSM%" set %SERVICE_NAME% AppEnvironmentExtra NODE_ENV=production
"%NSSM%" set %SERVICE_NAME% Start SERVICE_AUTO_START
"%NSSM%" set %SERVICE_NAME% AppExit Default Restart
"%NSSM%" set %SERVICE_NAME% AppRestartDelay 5000
"%NSSM%" set %SERVICE_NAME% AppStdout "%DATA_DIR%\logs\service.log"
"%NSSM%" set %SERVICE_NAME% AppStderr "%DATA_DIR%\logs\service-error.log"
"%NSSM%" set %SERVICE_NAME% AppStdoutCreationDisposition 4
"%NSSM%" set %SERVICE_NAME% AppStderrCreationDisposition 4
"%NSSM%" set %SERVICE_NAME% AppRotateFiles 1
"%NSSM%" set %SERVICE_NAME% AppRotateBytes 5242880
"%NSSM%" set %SERVICE_NAME% AppRotateOnline 1

:: Link to PostgreSQL only if that service exists
call "%~dp0detect_pg_service.bat"
if !errorlevel! equ 0 (
    echo [INFO] DependOnService: !PG_SERVICE_NAME! >> "%INSTALL_LOG%"
    echo [INFO] Linking to PostgreSQL service: !PG_SERVICE_NAME!
    "%NSSM%" set %SERVICE_NAME% DependOnService !PG_SERVICE_NAME!
) else (
    echo [WARN] PostgreSQL service not found — no dependency set. >> "%INSTALL_LOG%"
    echo [WARN] PostgreSQL service not found — starting without dependency.
)

:: --- Verify service is registered in Windows ---
sc query %SERVICE_NAME% >nul 2>&1
if !errorlevel! neq 0 (
    echo [ERROR] Service NOT registered in Windows after NSSM install! >> "%INSTALL_LOG%"
    echo [ERROR] Service was NOT registered in Windows Services.
    echo [ERROR] See log: %INSTALL_LOG%
    exit /b 1
)

echo [OK] Service registered in Windows Services. >> "%INSTALL_LOG%"
echo [OK] Service registered — look for "Restaurant POS - API Server" in services.msc

:: --- Start the service ---
echo [INFO] Starting service... >> "%INSTALL_LOG%"
echo [INFO] Starting service...
"%NSSM%" start %SERVICE_NAME%
if !errorlevel! neq 0 (
    echo [ERROR] nssm start failed with code !errorlevel! >> "%INSTALL_LOG%"
    echo [ERROR] Failed to start service.
    echo [ERROR] Check: %DATA_DIR%\logs\service-error.log
    exit /b 1
)

timeout /t 3 /nobreak >nul
sc query %SERVICE_NAME% | findstr /i "RUNNING" >nul 2>&1
if !errorlevel! equ 0 (
    echo [OK] Service is RUNNING. >> "%INSTALL_LOG%"
    echo [OK] Service is running.
) else (
    echo [WARN] Service installed but not yet running — check logs. >> "%INSTALL_LOG%"
    echo [WARN] Service installed but not running yet.
    echo [WARN] Check: %DATA_DIR%\logs\service-error.log
)

echo.
echo ==========================================
echo [SUCCESS] Service installed successfully!
echo.
echo  In services.msc look for:
echo    Name: Restaurant POS - API Server
echo    Internal name: %SERVICE_NAME%
echo.
echo  Logs: %DATA_DIR%\logs\
echo ==========================================
exit /b 0
