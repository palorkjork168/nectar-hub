const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

// What a member says about Nectar Hub. Shown on the homepage only after an admin approves it.
const Feedback = sequelize.define(
  "Feedback",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
    },
    // How the member describes themselves, for example "Accountant"
    headline: {
      type: DataTypes.STRING(80),
      allowNull: false,
    },
    message: {
      type: DataTypes.STRING(400),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("PENDING", "APPROVED", "DECLINED"),
      defaultValue: "PENDING",
      allowNull: false,
    },
    reviewed_by: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    reviewed_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "feedback",
    timestamps: true,
    underscored: true,
  }
);

module.exports = Feedback;
