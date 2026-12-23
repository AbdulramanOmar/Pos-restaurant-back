-- =============================================
-- Database & User Setup for Production
-- =============================================
-- Run as PostgreSQL superuser: psql -U postgres -f sql/setup_user.sql
-- Password is synced on EVERY install/reinstall (idempotent).

-- 1. Create application user if missing
DO
$do$
BEGIN
   IF NOT EXISTS (
      SELECT FROM pg_catalog.pg_roles
      WHERE  rolname = 'pos_app_user') THEN
      CREATE ROLE pos_app_user WITH LOGIN PASSWORD 'pos_app_secure_pw';
   END IF;
END
$do$;

-- 2. ALWAYS force password sync (fixes reinstall / upgrade desync)
ALTER ROLE pos_app_user WITH LOGIN PASSWORD 'pos_app_secure_pw';

-- 3. Grant database and schema privileges
GRANT ALL PRIVILEGES ON DATABASE restaurant_pos TO pos_app_user;
GRANT ALL ON SCHEMA public TO pos_app_user;
