@echo off
:: =============================================
:: Restaurant POS - Shared Install Constants
:: =============================================
:: Single source of truth for all install scripts.
:: Source this file: call "%~dp0install_constants.bat"

set "PG_PORT=5432"
set "PG_BIN=C:\Program Files\PostgreSQL\17\bin"
set "PG_INSTALL_DIR=C:\Program Files\PostgreSQL\17"
set "PG_DATA_DIR=C:\Program Files\PostgreSQL\17\data"
set "PG_SERVICE_NAME=postgresql-x64-17"
set "PG_SUPER_USER=postgres"
set "PG_SUPER_PASSWORD=pos_app_secure_pw"
set "DB_APP_USER=pos_app_user"
set "DB_APP_PASSWORD=pos_app_secure_pw"
set "DB_NAME=restaurant_pos"
set "API_PORT=5000"
set "SERVICE_NAME=RestaurantPOS_API"
set "DATA_DIR=%PROGRAMDATA%\RestaurantPOS"
