@echo off
:: =============================================
:: Restaurant POS - Database Setup (Standalone)
:: =============================================
:: Creates the database, user, and runs migrations.
:: Requires PostgreSQL to be already installed and running.
:: Must be run as Administrator.

call "%~dp0install_constants.bat"

pushd "%~dp0..\..\"
set ROOT_DIR=%CD%
popd

echo ==========================================
echo  Restaurant POS - Database Setup
echo ==========================================

:: Check if running as administrator
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] This script must be run as Administrator.
    exit /b 1
)

:: Verify psql is available
if not exist "%PG_BIN%\psql.exe" (
    echo [ERROR] PostgreSQL not found in: %PG_BIN%
    exit /b 1
)

set PATH=%PG_BIN%;%PATH%
set PGPASSWORD=%PG_SUPER_PASSWORD%

:: 0. Verify PostgreSQL superuser connection
echo [INFO] Testing PostgreSQL superuser connection...
psql -h 127.0.0.1 -U %PG_SUPER_USER% -p %PG_PORT% -c "SELECT 1" >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Cannot connect to PostgreSQL as '%PG_SUPER_USER%'.
    echo [ERROR] Expected superuser password: %PG_SUPER_PASSWORD%
    echo [ERROR] If PostgreSQL was installed separately, reset the postgres password first.
    exit /b 1
)
echo [OK] PostgreSQL superuser connection verified.

:: 1. Create database if it doesn't exist
echo [INFO] Checking if database exists...
psql -h 127.0.0.1 -U %PG_SUPER_USER% -p %PG_PORT% -tc "SELECT 1 FROM pg_database WHERE datname='%DB_NAME%'" 2>nul | findstr "1" >nul 2>&1
if %errorlevel% neq 0 (
    echo [INFO] Creating database %DB_NAME%...
    createdb -h 127.0.0.1 -U %PG_SUPER_USER% -p %PG_PORT% %DB_NAME%
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to create database.
        exit /b 1
    )
    echo [OK] Database created successfully.
) else (
    echo [OK] Database already exists.
)

:: 2. Create/sync application user and grant privileges
echo [INFO] Configuring application database user (force password sync)...
psql -h 127.0.0.1 -U %PG_SUPER_USER% -p %PG_PORT% -d %DB_NAME% -f "%~dp0..\sql\setup_user.sql"
if %errorlevel% neq 0 (
    echo [ERROR] Failed to configure application user.
    exit /b 1
)
echo [OK] Application user configured.

:: 3. Grant table-level permissions (safe on reinstall)
echo [INFO] Granting database permissions...
psql -h 127.0.0.1 -U %PG_SUPER_USER% -p %PG_PORT% -d %DB_NAME% -c "GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO %DB_APP_USER%;"
psql -h 127.0.0.1 -U %PG_SUPER_USER% -p %PG_PORT% -d %DB_NAME% -c "GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO %DB_APP_USER%;"
psql -h 127.0.0.1 -U %PG_SUPER_USER% -p %PG_PORT% -d %DB_NAME% -c "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO %DB_APP_USER%;"
psql -h 127.0.0.1 -U %PG_SUPER_USER% -p %PG_PORT% -d %DB_NAME% -c "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO %DB_APP_USER%;"
echo [OK] Permissions granted.

:: 4. Verify application user can authenticate
echo [INFO] Verifying application user authentication...
set PGPASSWORD=%DB_APP_PASSWORD%
psql -h 127.0.0.1 -U %DB_APP_USER% -p %PG_PORT% -d %DB_NAME% -c "SELECT 1" >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] pos_app_user authentication FAILED after password sync.
    echo [ERROR] Check pg_hba.conf and PostgreSQL logs.
    exit /b 1
)
echo [OK] Application user authentication verified.
set PGPASSWORD=%PG_SUPER_PASSWORD%

:: 5. Run migrations (as superuser — needed for CREATE EXTENSION)
echo [INFO] Running database migrations...
set DATABASE_URL=postgresql://%PG_SUPER_USER%:%PG_SUPER_PASSWORD%@127.0.0.1:%PG_PORT%/%DB_NAME%

set NODE_EXE=%ROOT_DIR%\node.exe
if not exist "%NODE_EXE%" (
    echo [WARN] Portable node.exe not found, looking for system node...
    set NODE_EXE=node
)

"%NODE_EXE%" "%~dp0migrate.js"
if %errorlevel% neq 0 (
    echo [ERROR] Migration runner failed.
    exit /b 1
)

:: 6. Final verification — app user can read schema
set PGPASSWORD=%DB_APP_PASSWORD%
psql -h 127.0.0.1 -U %DB_APP_USER% -p %PG_PORT% -d %DB_NAME% -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public'" >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Application user cannot access database schema.
    exit /b 1
)
echo [OK] Application user schema access verified.

echo.
echo ==========================================
echo [SUCCESS] Database setup completed successfully!
echo ==========================================
exit /b 0
