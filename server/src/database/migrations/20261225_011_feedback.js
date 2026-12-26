const { DataTypes } = require("sequelize");

module.exports = {
  async up({ context: q }) {
    // The development server may have created the table already
    if (await q.tableExists("feedback")) return;
    await q.createTable("feedback", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      user_id: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      headline: { type: DataTypes.STRING(80), allowNull: false },
      message: { type: DataTypes.STRING(400), allowNull: false },
      status: { type: DataTypes.ENUM("PENDING", "APPROVED", "DECLINED"), allowNull: false, defaultValue: "PENDING" },
      reviewed_by: { type: DataTypes.UUID, allowNull: true },
      reviewed_at: { type: DataTypes.DATE, allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });
  },

  async down({ context: q }) {
    await q.dropTable("feedback");
    await q.sequelize.query('DROP TYPE IF EXISTS "enum_feedback_status"');
  },
};
