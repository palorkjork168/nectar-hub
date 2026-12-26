const User = require("./User");
const Role = require("./Role");
const UserRole = require("./UserRole");
const Permission = require("./Permission");
const RolePermission = require("./RolePermission");
const CompanyUserRole = require("./CompanyUserRole");
const Company = require("./Company");
const Job = require("./Job");
const Application = require("./Application");
const UserProfile = require("./UserProfile");
const UserSkill = require("./UserSkill");
const Education = require("./Education");
const Experience = require("./Experience");
const JobSkill = require("./JobSkill");
const SavedJob = require("./SavedJob");
const Interview = require("./Interview");
const Notification = require("./Notification");
const AuditLog = require("./AuditLog");
const Category = require("./Category");
const ModerationReport = require("./ModerationReport");
const PlatformSetting = require("./PlatformSetting");
const Message = require("./Message");
const Feedback = require("./Feedback");

// User Role Many-to-Many
User.belongsToMany(Role, {
  through: UserRole,
  foreignKey: "user_id",
});

Role.belongsToMany(User, {
  through: UserRole,
  foreignKey: "role_id",
});

// Role Permission Many-to-Many
Role.belongsToMany(Permission, {
  through: RolePermission,
  foreignKey: "role_id",
  as: "permissions",
});

Permission.belongsToMany(Role, {
  through: RolePermission,
  foreignKey: "permission_id",
  as: "roles",
});

// Company User Role (Company-Scoped Roles: HR, RECRUITER)
User.hasMany(CompanyUserRole, {
  foreignKey: "user_id",
  as: "companyRoles",
});

CompanyUserRole.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

Company.hasMany(CompanyUserRole, {
  foreignKey: "company_id",
  as: "companyRoles",
});

CompanyUserRole.belongsTo(Company, {
  foreignKey: "company_id",
  as: "company",
});

Role.hasMany(CompanyUserRole, {
  foreignKey: "role_id",
  as: "companyAssignments",
});

CompanyUserRole.belongsTo(Role, {
  foreignKey: "role_id",
  as: "role",
});

User.hasMany(Company, {
  foreignKey: "owner_id",
  as: "ownedCompanies",
});

Company.belongsTo(User, {
  foreignKey: "owner_id",
  as: "owner",
});

Company.hasMany(Job, {
  foreignKey: "company_id",
});

Job.belongsTo(Company, {
  foreignKey: "company_id",
});

User.hasMany(Application, {
  foreignKey: "user_id",
  as: "applications",
});

Application.belongsTo(User, {
  foreignKey: "user_id",
  as: "applicant",
});

Job.hasMany(Application, {
  foreignKey: "job_id",
});

Application.belongsTo(Job, {
  foreignKey: "job_id",
});

// User Profile
User.hasOne(UserProfile, {
  foreignKey: "user_id",
});

UserProfile.belongsTo(User, {
  foreignKey: "user_id",
});

// User Skills
User.hasMany(UserSkill, {
  foreignKey: "user_id",
});

UserSkill.belongsTo(User, {
  foreignKey: "user_id",
});

// Education
User.hasMany(Education, {
  foreignKey: "user_id",
});

Education.belongsTo(User, {
  foreignKey: "user_id",
});

// Experience
User.hasMany(Experience, {
  foreignKey: "user_id",
});

Experience.belongsTo(User, {
  foreignKey: "user_id",
});

Job.hasMany(JobSkill, {
  foreignKey: "job_id",
  as: "skills",
});

JobSkill.belongsTo(Job, {
  foreignKey: "job_id",
  as: "job",
});

// Saved Jobs
User.hasMany(SavedJob, {
  foreignKey: "user_id",
  as: "savedJobs",
});

SavedJob.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

Job.hasMany(SavedJob, {
  foreignKey: "job_id",
  as: "saves",
});

SavedJob.belongsTo(Job, {
  foreignKey: "job_id",
  as: "job",
});

// Interview
Application.hasMany(Interview, {
  foreignKey: "application_id",
  as: "interviews",
});

Interview.belongsTo(Application, {
  foreignKey: "application_id",
  as: "application",
});

Interview.belongsTo(User, {
  foreignKey: "created_by",
  as: "creator",
});

User.hasMany(Interview, {
  foreignKey: "created_by",
  as: "createdInterviews",
});

// Notification
User.hasMany(Notification, {
  foreignKey: "user_id",
  as: "notifications",
});

Notification.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

// AuditLog
AuditLog.belongsTo(Company, {
  foreignKey: "company_id",
  as: "company",
});

Company.hasMany(AuditLog, {
  foreignKey: "company_id",
  as: "auditLogs",
});

AuditLog.belongsTo(User, {
  foreignKey: "actor_user_id",
  as: "actor",
});

User.hasMany(AuditLog, {
  foreignKey: "actor_user_id",
  as: "auditLogs",
});

// Application Message Associations
Application.hasMany(Message, {
  foreignKey: "application_id",
  as: "messages",
});

Message.belongsTo(Application, {
  foreignKey: "application_id",
  as: "application",
});

User.hasMany(Message, {
  foreignKey: "sender_id",
  as: "sentMessages",
});

Message.belongsTo(User, {
  foreignKey: "sender_id",
  as: "sender",
});

User.hasMany(Message, {
  foreignKey: "recipient_id",
  as: "receivedMessages",
});

Message.belongsTo(User, {
  foreignKey: "recipient_id",
  as: "recipient",
});

// Job Category Association
Job.belongsTo(Category, {
  foreignKey: "category_id",
  as: "category",
});

Category.hasMany(Job, {
  foreignKey: "category_id",
  as: "jobs",
});

User.hasOne(Feedback, {
  foreignKey: "user_id",
  onDelete: "CASCADE",
});

Feedback.belongsTo(User, {
  foreignKey: "user_id",
  as: "author",
});

module.exports = {
  User,
  Role,
  UserRole,
  Permission,
  RolePermission,
  CompanyUserRole,
  Company,
  Job,
  Application,
  UserProfile,
  UserSkill,
  Education,
  Experience,
  JobSkill,
  SavedJob,
  Interview,
  Notification,
  AuditLog,
  Category,
  ModerationReport,
  PlatformSetting,
  Message,
  Feedback,
};

