@echo off
:: =============================================
:: Restaurant POS - Install API Service Only
:: =============================================
:: Quick fix when PostgreSQL works but RestaurantPOS_API
:: is missing from services.msc.
:: Run as Administrator.

echo ==========================================
echo  Install Restaurant POS API Service
echo ==========================================
echo.

net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Right-click this file and choose "Run as administrator"
    pause
    exit /b 1
)

call "%~dp0create_env.bat"
if %errorlevel% neq 0 goto :fail

call "%~dp0install_service.bat"
if %errorlevel% neq 0 goto :fail

call "%~dp0verify_install.bat"
set RESULT=%errorlevel%

if %RESULT% equ 0 (
    echo.
    echo [SUCCESS] Restaurant POS API service is now installed and running!
    echo Open services.msc and look for: Restaurant POS - API Server
) else (
    echo.
    echo [FAIL] Service installed but API not responding yet.
    echo Check: C:\ProgramData\RestaurantPOS\logs\service-error.log
)
echo.
pause
exit /b %RESULT%

:fail
echo.
echo [FAIL] Could not install the API service.
echo Check: C:\ProgramData\RestaurantPOS\logs\install_service.log
echo.
pause
exit /b 1
