require("dotenv").config({ path: "./server/.env" });
const bcrypt = require("bcryptjs");
const {
  User,
  Company,
  Job,
  Application,
  EmploymentRecord,
  EmployeeProfile,
  Role,
  UserRole,
  Attendance,
} = require("../models");

async function enrich() {
  console.log("Seeding realistic candidates, employees, and applications...");

  const defaultPassword = await bcrypt.hash("Password123!", 10);

  // 1. Roles
  const jobSeekerRole = await Role.findOne({ where: { name: "JOB_SEEKER" } });
  const employeeRole = await Role.findOne({ where: { name: "EMPLOYEE" } });

  // 2. Realistic candidate profiles
  const sampleCandidates = [
    { first_name: "Alex", last_name: "Morgan", email: "alex.morgan@gmail.com", phone: "+855 12 888 111", title: "Senior Cloud Architect" },
    { first_name: "Sarah", last_name: "Parker", email: "sarah.parker@outlook.com", phone: "+855 10 777 222", title: "Product Designer (UI/UX)" },
    { first_name: "David", last_name: "Lin", email: "david.lin@dev.io", phone: "+855 17 666 333", title: "Full Stack Engineer" },
    { first_name: "Karen", last_name: "White", email: "karen.white@gmail.com", phone: "+855 92 555 444", title: "DevOps Specialist" },
    { first_name: "Piseth", last_name: "Tang", email: "piseth.tang@gmail.com", phone: "+855 11 444 555", title: "React Frontend Developer" },
    { first_name: "Kimlong", last_name: "Heng", email: "kimlong.heng@gmail.com", phone: "+855 15 333 666", title: "Node.js Backend Engineer" },
    { first_name: "Sophea", last_name: "Roth", email: "sophea.roth@outlook.com", phone: "+855 89 222 777", title: "Brand & Marketing Specialist" },
    { first_name: "Dara", last_name: "Som", email: "dara.som@gmail.com", phone: "+855 93 111 888", title: "QA Automation Engineer" },
    { first_name: "Chantha", last_name: "Meas", email: "chantha.meas@gmail.com", phone: "+855 78 999 000", title: "Product Manager" },
    { first_name: "Bopha", last_name: "Chea", email: "bopha.chea@gmail.com", phone: "+855 16 888 999", title: "HR Operations Associate" },
  ];

  const companies = await Company.findAll({ where: { status: "ACTIVE" }, limit: 5 });
  const publishedJobs = await Job.findAll({ where: { status: "PUBLISHED" }, limit: 10 });

  for (let i = 0; i < sampleCandidates.length; i++) {
    const c = sampleCandidates[i];
    let user = await User.findOne({ where: { email: c.email } });
    if (!user) {
      user = await User.create({
        first_name: c.first_name,
        last_name: c.last_name,
        email: c.email,
        phone: c.phone,
        password_hash: defaultPassword,
        status: "ACTIVE",
      });
    }

    // Assign roles
    if (jobSeekerRole) {
      await UserRole.findOrCreate({ where: { user_id: user.id, role_id: jobSeekerRole.id } });
    }

    // Make some candidates employees of Smart Axiata or ABA Bank
    if (i < 5 && companies.length > 0 && employeeRole) {
      await UserRole.findOrCreate({ where: { user_id: user.id, role_id: employeeRole.id } });

      const targetComp = companies[i % companies.length];
      await EmploymentRecord.findOrCreate({
        where: { user_id: user.id, company_id: targetComp.id },
        defaults: {
          status: "ACTIVE",
          employment_type: "FULL_TIME",
          hire_date: new Date(),
        },
      });

      await EmployeeProfile.findOrCreate({
        where: { user_id: user.id },
        defaults: {
          department: i % 2 === 0 ? "Engineering" : "Product & Design",
          joined_date: new Date(),
        },
      });

      // Seed attendance today
      await Attendance.findOrCreate({
        where: { user_id: user.id, company_id: targetComp.id },
        defaults: {
          date: new Date().toISOString().split("T")[0],
          check_in_time: new Date(),
          status: "PRESENT",
          location_status: "INSIDE_GEOFENCE",
        },
      });
    }

    // Submit an application to a published job
    if (publishedJobs.length > 0) {
      const targetJob = publishedJobs[i % publishedJobs.length];
      await Application.findOrCreate({
        where: { job_id: targetJob.id, user_id: user.id },
        defaults: {
          status: i % 3 === 0 ? "REVIEWING" : i % 3 === 1 ? "INTERVIEW" : "PENDING",
          cover_letter: `I am thrilled to apply for this ${targetJob.title} role. With over 4 years of experience, I believe I can deliver strong results.`,
        },
      });
    }
  }

  console.log("Enriched! Final counts:", {
    users: await User.count(),
    companies: await Company.count(),
    jobs: await Job.count(),
    applications: await Application.count(),
    employments: await EmploymentRecord.count(),
  });

  process.exit(0);
}

enrich().catch((e) => {
  console.error("Enrich error:", e);
  process.exit(1);
});
