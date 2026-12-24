const { DataTypes } = require("sequelize");

module.exports = {
  async up({ context: q }) {
    await q.sequelize.transaction(async (transaction) => {
      const jobs = await q.describeTable("jobs");
      if (!jobs.published_at) {
        await q.addColumn("jobs", "published_at", { type: DataTypes.DATE, allowNull: true }, { transaction });
        // The expiry period starts now, so no job disappears because of this upgrade
        await q.sequelize.query("UPDATE jobs SET published_at = NOW() WHERE status = 'PUBLISHED'", { transaction });
      }

      // The API and the website both use ONSITE
      await q.sequelize.query("ALTER TABLE jobs ALTER COLUMN workplace_type SET DEFAULT 'ONSITE'", { transaction });
      await q.sequelize.query("UPDATE jobs SET workplace_type = 'ONSITE' WHERE workplace_type = 'ON_SITE'", { transaction });

      // Contact messages now go to this address, and the old default was a placeholder
      await q.sequelize.query(
        `DO $$ BEGIN
           IF to_regclass('platform_settings') IS NOT NULL THEN
             UPDATE platform_settings SET value = 'support@nectarhub.asia'
             WHERE key = 'support_email' AND value = 'governance@nectar.local';
           END IF;
         END $$`,
        { transaction }
      );
    });
  },

  async down({ context: q }) {
    await q.removeColumn("jobs", "published_at");
  },
};
