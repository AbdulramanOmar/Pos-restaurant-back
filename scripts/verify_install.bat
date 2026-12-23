@echo off
:: =============================================
:: Restaurant POS - Post-Install Verification
:: =============================================

call "%~dp0install_constants.bat"

pushd "%~dp0..\..\"
set ROOT_DIR=%CD%
popd

set NSSM=%ROOT_DIR%\tools\nssm.exe
set LOG_FILE=%DATA_DIR%\logs\service-error.log
set INSTALL_LOG=%DATA_DIR%\logs\install_service.log

echo ==========================================
echo  Restaurant POS - Install Verification
echo ==========================================

:: Check service exists in Windows
sc query %SERVICE_NAME% >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Service '%SERVICE_NAME%' NOT found in Windows Services!
    echo [ERROR] Run install_api_service.bat as Administrator.
    if exist "%INSTALL_LOG%" (
        echo.
        echo --- install_service.log ---
        type "%INSTALL_LOG%"
        echo ---------------------------
    )
    exit /b 1
)

echo [OK] Service '%SERVICE_NAME%' found in Windows Services.

:: Ensure service is started (just in case it wasn't)
echo [INFO] Ensuring API service is running...
"%NSSM%" start %SERVICE_NAME% >nul 2>&1

:: Wait for server startup (up to 60 seconds)
echo [INFO] Waiting for API server on port %API_PORT%...
set /a ATTEMPTS=0
:wait_loop
set /a ATTEMPTS+=1
if %ATTEMPTS% GTR 20 goto :api_failed

powershell -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:%API_PORT%/health' -UseBasicParsing -TimeoutSec 3; exit [int]($r.StatusCode -ne 200) } catch { exit 1 }" >nul 2>&1
if %errorlevel% equ 0 goto :api_ok

timeout /t 3 /nobreak >nul
goto :wait_loop

:api_ok
echo [OK] API server is healthy on port %API_PORT%.
echo.
echo ==========================================
echo [SUCCESS] Installation verified successfully!
echo ==========================================
exit /b 0

:api_failed
echo [ERROR] API server did not respond on port %API_PORT%.
echo [ERROR] Service is registered but not responding.
echo [ERROR] Check: %LOG_FILE%
if exist "%LOG_FILE%" (
    echo.
    echo --- Last 10 lines of service-error.log ---
    powershell -Command "Get-Content '%LOG_FILE%' -Tail 10"
    echo --------------------------------------------
)
exit /b 1
