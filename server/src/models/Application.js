const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Application = sequelize.define(
  "Application",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    job_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },

    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },

    cover_letter: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    cv_url: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    status: {
      type: DataTypes.ENUM(
        "PENDING",
        "REVIEWING",
        "SHORTLISTED",
        "INTERVIEW",
        "OFFERED",
        "HIRED",
        "ACCEPTED", // backwards compatibility
        "REJECTED",
        "WITHDRAWN"
      ),
      defaultValue: "PENDING",
      allowNull: false,
    },

    candidate_snapshot: {
      type: DataTypes.JSONB,
      allowNull: true,
    },

    custom_data: {
      type: DataTypes.JSONB,
      allowNull: true, // expected_salary, years_of_experience, education, portfolio_url
    },

    rejection_reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    timeline: {
      type: DataTypes.JSONB,
      defaultValue: [],
    },
  },
  {
    tableName: "applications",
    timestamps: true,
    underscored: true,

    indexes: [
      {
        unique: true,
        fields: ["job_id", "user_id"],
      },
    ],
  }
);

module.exports = Application;
