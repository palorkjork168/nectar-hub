const { Role } = require("../models");
const { seedPermissions } = require("./seedPermissions");

const defaultRoles = [
  {
    name: "ADMIN",
    description: "System administrator with full platform access",
  },
  {
    name: "JOB_SEEKER",
    description: "User searching and applying for jobs",
  },
  {
    name: "EMPLOYER",
    description: "Company owner and representative",
  },
  {
    name: "HR",
    description: "Human resources specialist viewing company recruitment activity",
  },
  {
    name: "RECRUITER",
    description: "Recruiter managing jobs, candidates, and interviews",
  },
];

const seedRoles = async () => {
  for (const role of defaultRoles) {
    await Role.findOrCreate({
      where: {
        name: role.name,
      },
      defaults: role,
    });
  }

  console.log("Default roles seeded successfully!");

  await seedPermissions();
};

module.exports = seedRoles;
