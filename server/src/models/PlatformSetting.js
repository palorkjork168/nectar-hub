const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const PlatformSetting = sequelize.define(
  "PlatformSetting",
  {
    key: {
      type: DataTypes.STRING,
      primaryKey: true,
    },
    value: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    description: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    updated_by: {
      type: DataTypes.UUID,
      allowNull: true,
    },
  },
  {
    tableName: "platform_settings",
    timestamps: true,
    underscored: true,
  }
);

module.exports = PlatformSetting;

