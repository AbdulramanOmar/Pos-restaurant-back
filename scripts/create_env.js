/**
 * Creates or updates the production .env file.
 * Always syncs database credentials; preserves JWT_SECRET on upgrades.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ENV_DIR = path.join(
  process.env.PROGRAMDATA || "C:\\ProgramData",
  "RestaurantPOS",
  "config",
);
const ENV_FILE = path.join(ENV_DIR, ".env");

const DB = {
  user: "pos_app_user",
  password: "pos_app_secure_pw",
  database: "restaurant_pos",
  port: "5432",
};

function parseEnv(content) {
  const vars = {};
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    vars[trimmed.slice(0, idx)] = trimmed.slice(idx + 1);
  }
  return vars;
}

function buildEnv(jwtSecret) {
  const url = `postgresql://${DB.user}:${DB.password}@127.0.0.1:${DB.port}/${DB.database}`;
  return [
    "# Restaurant POS - Production Configuration",
    "# Generated automatically by the installer",
    "# DO NOT EDIT unless you know what you are doing",
    "",
    "NODE_ENV=production",
    "PORT=5000",
    `DATABASE_URL=${url}`,
    `DB_PORT=${DB.port}`,
    `DB_USER=${DB.user}`,
    `DB_PASSWORD=${DB.password}`,
    `DB_DATABASE=${DB.database}`,
    `JWT_SECRET=${jwtSecret}`,
    "JWT_EXPIRES_IN=7d",
    "CLIENT_URL=http://localhost:5000",
    "",
  ].join("\r\n");
}

function main() {
  fs.mkdirSync(ENV_DIR, { recursive: true });

  let jwtSecret = crypto.randomBytes(48).toString("base64url");

  if (fs.existsSync(ENV_FILE)) {
    const existing = parseEnv(fs.readFileSync(ENV_FILE, "utf8"));
    if (existing.JWT_SECRET) {
      jwtSecret = existing.JWT_SECRET;
      console.log("[ENV] Preserving existing JWT_SECRET");
    } else {
      console.log(
        "[ENV] Existing .env found but no JWT_SECRET — generating new one",
      );
    }
    console.log("[ENV] Syncing database credentials");
  } else {
    console.log("[ENV] Creating new production .env file");
  }

  fs.writeFileSync(ENV_FILE, buildEnv(jwtSecret), "utf8");
  console.log("[ENV] Configuration written to:", ENV_FILE);
}

main();
