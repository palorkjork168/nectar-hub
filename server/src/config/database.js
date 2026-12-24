const { Sequelize } = require("sequelize");

// Configure connection pool safely with respect to environment overrides and database host connection limits
const requestedMax = parseInt(process.env.DB_POOL_MAX || "20", 10);
const poolMax = Math.max(5, Math.min(requestedMax, 50));
const poolMin = Math.max(0, parseInt(process.env.DB_POOL_MIN || "2", 10));
const poolAcquire = parseInt(process.env.DB_POOL_ACQUIRE || "30000", 10);
const poolIdle = parseInt(process.env.DB_POOL_IDLE || "10000", 10);

const options = {
  dialect: "postgres",
  logging: false,
  pool: {
    max: poolMax,
    min: poolMin,
    acquire: poolAcquire,
    idle: poolIdle,
  },
};

// DATABASE_URL wins over the individual DB_* fields.
// ?sslmode=require verifies the certificate; ?sslmode=no-verify encrypts without verifying it.
const createFromUrl = (databaseUrl) => {
  const url = new URL(databaseUrl);
  const sslMode = url.searchParams.get("sslmode") || "disable";
  const ssl = sslMode === "disable" ? undefined : { rejectUnauthorized: sslMode !== "no-verify" };

  return new Sequelize(
    decodeURIComponent(url.pathname.slice(1)),
    decodeURIComponent(url.username),
    decodeURIComponent(url.password),
    {
      ...options,
      host: url.hostname,
      port: url.port || 5432,
      ...(ssl && { dialectOptions: { ssl } }),
    }
  );
};

const sequelize = process.env.DATABASE_URL
  ? createFromUrl(process.env.DATABASE_URL)
  : new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD, {
      ...options,
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
    });

module.exports = sequelize;
