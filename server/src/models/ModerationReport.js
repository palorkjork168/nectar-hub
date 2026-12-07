const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const ModerationReport = sequelize.define(
  "ModerationReport",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    reporter_id: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    entity_type: {
      type: DataTypes.ENUM("JOB", "COMPANY", "USER"),
      allowNull: false,
    },
    entity_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("PENDING", "INVESTIGATING", "RESOLVED", "DISMISSED"),
      defaultValue: "PENDING",
      allowNull: false,
    },
    investigation_notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    action_taken: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    resolved_by: {
      type: DataTypes.UUID,
      allowNull: true,
    },
  },
  {
    tableName: "moderation_reports",
    timestamps: true,
    underscored: true,
  }
);

module.exports = ModerationReport;

