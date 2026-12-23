@echo off
:: =============================================
:: Restaurant POS - PostgreSQL Silent Installation
:: =============================================
:: Wrapper — delegates to ensure_postgresql.bat

call "%~dp0ensure_postgresql.bat" %*
exit /b %errorlevel%
