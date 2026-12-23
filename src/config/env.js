const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

/**
 * Loads environment variables:
 * - Production (NODE_ENV=production): C:\ProgramData\RestaurantPOS\config\.env
 * - Development (npm run dev): backend/.env in the project folder
 */
function loadConfig() {
  const isWindows = process.platform === 'win32';

  const prodConfigDir = isWindows
    ? path.join(process.env.PROGRAMDATA || 'C:\\ProgramData', 'RestaurantPOS', 'config')
    : '/etc/restaurantpos/config';

  const prodConfigPath = path.join(prodConfigDir, '.env');
  const localConfigPath = path.join(__dirname, '../../.env');

  const prodExists = fs.existsSync(prodConfigPath);
  const localExists = fs.existsSync(localConfigPath);
  const isProduction = process.env.NODE_ENV === 'production';

  // Windows service / production install → ProgramData config
  if (isProduction && prodExists) {
    console.log(`[CONFIG] Loaded production config: ${prodConfigPath}`);
    dotenv.config({ path: prodConfigPath });
    return;
  }

  // npm run dev → local project .env (even if production .env exists on same machine)
  if (localExists) {
    console.log(`[CONFIG] Loaded development config: ${localConfigPath}`);
    dotenv.config({ path: localConfigPath });
    if (!process.env.NODE_ENV) {
      process.env.NODE_ENV = 'development';
    }
    return;
  }

  // Fallback to production config when no local .env (e.g. installed app folder)
  if (prodExists) {
    console.log(`[CONFIG] Loaded production config: ${prodConfigPath}`);
    dotenv.config({ path: prodConfigPath });
    if (!process.env.NODE_ENV) {
      process.env.NODE_ENV = 'production';
    }
    return;
  }

  console.warn('[CONFIG] Warning: No .env file found. Using system environment.');
  dotenv.config();
}

module.exports = loadConfig;
