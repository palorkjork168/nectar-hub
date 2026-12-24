const { Role, Permission, RolePermission } = require("../models");

const defaultPermissions = [
  // Company
  { name: "company.view", description: "View company profile and details", category: "company" },
  { name: "company.update", description: "Update company profile and settings", category: "company" },

  // Jobs
  { name: "jobs.view", description: "View company job listings", category: "jobs" },
  { name: "jobs.create", description: "Create and publish new job postings", category: "jobs" },
  { name: "jobs.update", description: "Edit existing job postings and skills", category: "jobs" },
  { name: "jobs.close", description: "Close or unpublish job postings", category: "jobs" },

  // Applicants
  { name: "applicants.view", description: "View candidate profiles and job applications", category: "applicants" },
  { name: "applicants.update_status", description: "Progress candidate application status", category: "applicants" },

  // Interviews
  { name: "interviews.view", description: "View scheduled interviews and feedback", category: "interviews" },
  { name: "interviews.schedule", description: "Schedule new interviews with candidates", category: "interviews" },
  { name: "interviews.update", description: "Reschedule or modify interview details", category: "interviews" },
  { name: "interviews.cancel", description: "Cancel scheduled interviews", category: "interviews" },

  // Analytics
  { name: "analytics.platform.view", description: "View platform-wide operational analytics and trends", category: "analytics" },
  { name: "analytics.company.view", description: "View company recruitment analytics", category: "analytics" },

  // Audit
  { name: "audit.view", description: "View company security and administrative audit logs", category: "audit" },

  // System Administration
  { name: "users.manage", description: "Global user management and account controls", category: "admin" },
  { name: "roles.manage", description: "Manage system and company roles and permissions", category: "admin" },
];

const rolePermissionsMap = {
  ADMIN: [
    "company.view", "company.update",
    "jobs.view", "jobs.create", "jobs.update", "jobs.close",
    "applicants.view", "applicants.update_status",
    "interviews.view", "interviews.schedule", "interviews.update", "interviews.cancel",
    "analytics.platform.view", "analytics.company.view",
    "users.manage", "roles.manage", "audit.view"
  ],
  EMPLOYER: [
    "company.view", "company.update",
    "jobs.view", "jobs.create", "jobs.update", "jobs.close",
    "applicants.view", "applicants.update_status",
    "interviews.view", "interviews.schedule", "interviews.update", "interviews.cancel",
    "analytics.company.view", "audit.view"
  ],
  HR: [
    "analytics.company.view", "audit.view"
  ],
  RECRUITER: [
    "jobs.view", "jobs.create", "jobs.update", "jobs.close",
    "applicants.view", "applicants.update_status",
    "interviews.view", "interviews.schedule", "interviews.update", "interviews.cancel",
    "analytics.company.view"
  ],
  JOB_SEEKER: [
    // Job seeker uses candidate endpoints governed by ownership / candidate role
  ],
};

const seedPermissions = async () => {
  // 1. Seed all permissions idempotently
  const permissionRecords = {};
  for (const perm of defaultPermissions) {
    const [record] = await Permission.findOrCreate({
      where: { name: perm.name },
      defaults: perm,
    });
    permissionRecords[perm.name] = record;
  }

  // 2. Map permissions to roles idempotently
  for (const [roleName, permNames] of Object.entries(rolePermissionsMap)) {
    const role = await Role.findOne({ where: { name: roleName } });
    if (!role) continue;

    for (const permName of permNames) {
      const permission = permissionRecords[permName];
      if (permission) {
        await RolePermission.findOrCreate({
          where: {
            role_id: role.id,
            permission_id: permission.id,
          },
          defaults: {
            role_id: role.id,
            permission_id: permission.id,
          },
        });
      }
    }
  }

  console.log("Permissions and role-permission mappings seeded successfully!");
};

module.exports = {
  defaultPermissions,
  rolePermissionsMap,
  seedPermissions,
};


