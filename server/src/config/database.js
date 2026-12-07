const { Sequelize } = require("sequelize");

// Configure connection pool safely with respect to environment overrides and database host connection limits
const requestedMax = parseInt(process.env.DB_POOL_MAX || "20", 10);
const poolMax = Math.max(5, Math.min(requestedMax, 50));
const poolMin = Math.max(0, parseInt(process.env.DB_POOL_MIN || "2", 10));
const poolAcquire = parseInt(process.env.DB_POOL_ACQUIRE || "30000", 10);
const poolIdle = parseInt(process.env.DB_POOL_IDLE || "10000", 10);

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: "postgres",
    logging: false,
    pool: {
      max: poolMax,
      min: poolMin,
      acquire: poolAcquire,
      idle: poolIdle,
    },
  }
);

module.exports = sequelize;