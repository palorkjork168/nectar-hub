const fs = require("fs");
const path = require("path");

// Databases that predate migrations already have these tables, so they are left as they are.
// An empty database gets the full schema.
module.exports = {
  async up({ context: queryInterface }) {
    const { sequelize } = queryInterface;
    const [[{ existing }]] = await sequelize.query("SELECT to_regclass('users') AS existing");
    if (existing) return;

    const schema = fs.readFileSync(path.join(__dirname, "20260923_000_baseline.sql"), "utf8");
    await sequelize.transaction((transaction) => sequelize.query(schema, { transaction }));
  },
  // Deliberately does nothing: reverting the baseline would delete every table.
  async down() {},
};
