require("dotenv").config();
const { DataTypes } = require("sequelize");
const sequelize = require("../../config/database");

async function up({ context } = {}) {
  const q = context || sequelize.getQueryInterface();

  const [cols] = await sequelize.query(`
    SELECT column_name FROM information_schema.columns WHERE table_name = 'users';
  `);
  const existingCols = cols.map((c) => c.column_name);

  if (!existingCols.includes("token_version")) {
    await sequelize.query(`
      ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;
    `);
    console.log("✓ Added token_version to users table");
  }
}

async function down({ context } = {}) {
  const q = context || sequelize.getQueryInterface();

  const [cols] = await sequelize.query(`
    SELECT column_name FROM information_schema.columns WHERE table_name = 'users';
  `);
  const existingCols = cols.map((c) => c.column_name);

  if (existingCols.includes("token_version")) {
    await sequelize.query(`
      ALTER TABLE users DROP COLUMN token_version;
    `);
    console.log("✓ Dropped token_version from users table");
  }
}

module.exports = { up, down };

if (require.main === module) {
  up()
    .then(() => {
      console.log("Migration 20261109_009_user_token_version completed successfully.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Migration error:", err);
      process.exit(1);
    });
}

