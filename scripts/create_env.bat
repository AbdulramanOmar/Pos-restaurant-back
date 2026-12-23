@echo off
:: =============================================
:: Restaurant POS - Create / Sync Production .env
:: =============================================
:: Must run BEFORE database setup and service start.

pushd "%~dp0..\..\"
set ROOT_DIR=%CD%
popd

set NODE_EXE=%ROOT_DIR%\node.exe
if not exist "%NODE_EXE%" set NODE_EXE=node

echo [INFO] Creating / syncing production configuration...
"%NODE_EXE%" "%~dp0create_env.js"
if %errorlevel% neq 0 (
    echo [ERROR] Failed to create .env file.
    exit /b 1
)

echo [OK] Production .env ready.
exit /b 0
