@echo off
:: =============================================
:: Restaurant POS - Ensure PostgreSQL Service
:: =============================================
:: Guarantees PostgreSQL binaries AND Windows service exist.
:: Registers the service with pg_ctl if binaries exist but service is missing.
:: Runs the bundled installer if PostgreSQL is not installed at all.
:: Must be run as Administrator.

call "%~dp0install_constants.bat"

set PG_INSTALLER=%~1
set PG_INSTALL_DIR=C:\Program Files\PostgreSQL\17
set PG_DATA_DIR=C:\Program Files\PostgreSQL\17\data
set PG_CTL=%PG_INSTALL_DIR%\bin\pg_ctl.exe

echo ==========================================
echo  Restaurant POS - Ensure PostgreSQL
echo ==========================================

net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] This script must be run as Administrator.
    exit /b 1
)

:: --- Case A: PostgreSQL binaries already present ---
if exist "%PG_BIN%\psql.exe" (
    echo [OK] PostgreSQL binaries found at: %PG_BIN%

    call "%~dp0detect_pg_service.bat"
    if %errorlevel% equ 0 (
        echo [OK] PostgreSQL service found: %PG_SERVICE_NAME%
        goto :ensure_running
    )

    echo [WARN] PostgreSQL installed but Windows service is MISSING.
    echo [INFO] Registering PostgreSQL as a Windows service...

    if not exist "%PG_DATA_DIR%" (
        echo [ERROR] Data directory not found: %PG_DATA_DIR%
        echo [ERROR] PostgreSQL installation appears corrupt. Re-run Setup.exe.
        exit /b 1
    )

    if not exist "%PG_CTL%" (
        echo [ERROR] pg_ctl.exe not found: %PG_CTL%
        exit /b 1
    )

    :: Remove stale service entry if any
    sc query postgresql-x64-17 >nul 2>&1
    if %errorlevel% equ 0 (
        net stop postgresql-x64-17 >nul 2>&1
        sc delete postgresql-x64-17 >nul 2>&1
        timeout /t 2 /nobreak >nul
    )

    "%PG_CTL%" register -N "postgresql-x64-17" -D "%PG_DATA_DIR%" -S auto
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to register PostgreSQL Windows service.
        exit /b 1
    )

    echo [OK] PostgreSQL service registered: postgresql-x64-17
    set PG_SERVICE_NAME=postgresql-x64-17
    goto :ensure_running
)

:: --- Case B: PostgreSQL not installed — run silent installer ---
echo [INFO] PostgreSQL not found. Running silent installer...

if not defined PG_INSTALLER (
    echo [ERROR] PostgreSQL installer path not provided.
    echo [ERROR] Re-run Setup.exe or pass the installer .exe as argument.
    exit /b 1
)

if not exist "%PG_INSTALLER%" (
    echo [ERROR] Installer not found: %PG_INSTALLER%
    exit /b 1
)

echo [INFO] Installing PostgreSQL 17 (may take several minutes)...
"%PG_INSTALLER%" ^
    --mode unattended ^
    --unattendedmodeui none ^
    --superpassword "%PG_SUPER_PASSWORD%" ^
    --serverport %PG_PORT% ^
    --prefix "%PG_INSTALL_DIR%" ^
    --datadir "%PG_DATA_DIR%" ^
    --servicename postgresql-x64-17 ^
    --serviceaccount postgres ^
    --servicepassword "%PG_SUPER_PASSWORD%" ^
    --install_runtimes 0

if %errorlevel% neq 0 (
    echo [WARN] PostgreSQL silent installation failed (exit code %errorlevel%).
    echo [INFO] Retrying with visible Installer UI so you can see the issue...
    
    :: Use PowerShell to show a message box to the user so they know what's happening
    powershell -Command "Add-Type -AssemblyName PresentationFramework; [System.Windows.MessageBox]::Show('التثبيت الصامت لقاعدة البيانات فشل. ستظهر لك الآن شاشة تثبيت قاعدة البيانات (PostgreSQL) يدوياً. الرجاء الضغط على Next حتى النهاية، وإذا طلب كلمة سر اكتب: pos_app_secure_pw', 'تنبيه هام', 'OK', 'Warning')"
    
    "%PG_INSTALLER%"
    
    if %errorlevel% neq 0 (
        echo [ERROR] Manual installation also failed.
        exit /b 1
    )
)

echo [OK] PostgreSQL installer finished.
set PG_SERVICE_NAME=postgresql-x64-17
timeout /t 5 /nobreak >nul

:ensure_running
call "%~dp0detect_pg_service.bat"
if %errorlevel% neq 0 (
    echo [WARN] PostgreSQL installed but Windows service is MISSING.
    echo [INFO] Registering PostgreSQL as a Windows service manually...
    
    if exist "%PG_CTL%" if exist "%PG_DATA_DIR%" (
        "%PG_CTL%" register -N "postgresql-x64-17" -D "%PG_DATA_DIR%" -S auto
        set PG_SERVICE_NAME=postgresql-x64-17
    ) else (
        echo [ERROR] Cannot register service manually. Missing pg_ctl or data dir.
        exit /b 1
    )
)

echo [INFO] Ensuring service '%PG_SERVICE_NAME%' is running...
sc query %PG_SERVICE_NAME% | findstr /i "RUNNING" >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] PostgreSQL service is running.
    goto :done
)

net start %PG_SERVICE_NAME% >nul 2>&1
if %errorlevel% neq 0 (
    echo [WARN] net start failed — waiting for service to come up...
)

set /a WAIT=0
:wait_loop
set /a WAIT+=1
if %WAIT% GTR 20 (
    echo [ERROR] PostgreSQL service did not start within 60 seconds.
    echo [ERROR] Check Windows Event Viewer and: %PG_DATA_DIR%\log\
    exit /b 1
)

sc query %PG_SERVICE_NAME% | findstr /i "RUNNING" >nul 2>&1
if %errorlevel% equ 0 goto :running_ok

timeout /t 3 /nobreak >nul
goto :wait_loop

:running_ok
echo [OK] PostgreSQL service is running.

:done
echo.
echo ==========================================
echo [SUCCESS] PostgreSQL is ready.
echo   Service: %PG_SERVICE_NAME%
echo   Port:    %PG_PORT%
echo ==========================================
exit /b 0
