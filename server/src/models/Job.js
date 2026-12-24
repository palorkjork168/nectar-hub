const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Job = sequelize.define(
  "Job",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    company_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },

    category_id: {
      type: DataTypes.UUID,
      allowNull: true,
    },

    title: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    department: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },

    requirements: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    responsibilities: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    employment_type: {
      type: DataTypes.ENUM(
        "FULL_TIME",
        "PART_TIME",
        "INTERNSHIP",
        "CONTRACT",
        "FREELANCE"
      ),
      allowNull: false,
    },

    workplace_type: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "ONSITE", // 'ONSITE', 'REMOTE', 'HYBRID'
    },

    experience_level: {
      type: DataTypes.ENUM(
        "ENTRY",
        "JUNIOR",
        "MID",
        "SENIOR",
        "LEAD"
      ),
      allowNull: true,
    },

    salary_type: {
      type: DataTypes.STRING,
      defaultValue: "RANGE", // 'FIXED', 'RANGE', 'NEGOTIABLE'
    },

    salary_min: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
    },

    salary_max: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
    },

    salary_currency: {
      type: DataTypes.STRING,
      defaultValue: "USD",
    },

    pay_period: {
      type: DataTypes.STRING,
      defaultValue: "MONTHLY", // 'MONTHLY', 'YEARLY', 'HOURLY'
    },

    is_salary_visible: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },

    vacancy_count: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
    },

    location: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    is_remote: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },

    benefits: {
      type: DataTypes.JSONB,
      defaultValue: [],
    },

    application_requirements: {
      type: DataTypes.JSONB,
      defaultValue: {
        req_cv: true,
        req_cover_letter: false,
        req_expected_salary: false,
        req_experience_years: false,
        req_education: false,
        req_portfolio: false,
      },
    },

    application_deadline: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    status: {
      type: DataTypes.ENUM(
        "DRAFT",
        "PUBLISHED",
        "PAUSED",
        "CLOSED",
        "ARCHIVED"
      ),
      defaultValue: "DRAFT",
    },

    published_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    deleted_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "jobs",
    timestamps: true,
    underscored: true,
    paranoid: false, // We handle deleted_at soft delete
    hooks: {
      // Publishing (again) restarts the expiry period
      beforeSave: (job) => {
        if (job.changed("status") && job.status === "PUBLISHED") job.published_at = new Date();
      },
    },
  }
);

module.exports = Job;
