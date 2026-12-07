require("dotenv").config({ path: "./server/.env" });
const { Op } = require("sequelize");
const {
  User,
  Company,
  Job,
  Application,
  EmploymentRecord,
  Attendance,
  AttendanceCorrectionRequest,
  WorkSchedule,
  LeaveRequest,
  CompanyLocation,
  UserRole,
} = require("../models");

async function seedRealistic() {
  console.log("Cleaning test dummy records ('A', 'B', timestamped users)...");

  // Keep these core users
  const KEEP_EMAILS = [
    "test@example.com",
    "palorkjork@example.com",
    "test@gmail.com",
    "admin_qa@test.com",
  ];

  // Find all test/junk users
  const junkUsers = await User.findAll({
    where: {
      [Op.and]: [
        { email: { [Op.notIn]: KEEP_EMAILS } },
        {
          [Op.or]: [
            { email: { [Op.like]: "%@x.com" } },
            { email: { [Op.like]: "%_178%@%" } },
            { email: { [Op.like]: "%_179%@%" } },
            { email: { [Op.like]: "%@wayne.com" } },
            { email: { [Op.like]: "%@lexcorp.com" } },
            { email: { [Op.like]: "%@dailybugle.com" } },
            { email: { [Op.like]: "%@brooklyn.edu" } },
            { email: { [Op.like]: "%_test.com" } },
          ],
        },
      ],
    },
    attributes: ["id"],
  });
  const junkUserIds = junkUsers.map((u) => u.id);
  console.log(`Found ${junkUserIds.length} junk users to purge.`);

  // Find companies owned by junk users OR named "A", "B", etc.
  const junkCompanies = await Company.findAll({
    where: {
      [Op.or]: [
        { owner_id: { [Op.in]: junkUserIds } },
        { name: { [Op.in]: ["A", "B", "Company A", "Company B", "Wayne Tech", "LexCorp", "Daily Bugle"] } },
      ],
    },
    attributes: ["id"],
  });
  const junkCompIds = junkCompanies.map((c) => c.id);
  console.log(`Found ${junkCompIds.length} junk companies to purge.`);

  if (junkCompIds.length > 0) {
    const jobsToDelete = await Job.findAll({ where: { company_id: { [Op.in]: junkCompIds } }, attributes: ["id"] });
    const jobIdsToDelete = jobsToDelete.map((j) => j.id);

    if (jobIdsToDelete.length > 0) {
      await Application.destroy({ where: { job_id: { [Op.in]: jobIdsToDelete } } });
      await Job.destroy({ where: { id: { [Op.in]: jobIdsToDelete } } });
    }

    await AttendanceCorrectionRequest.destroy({ where: { company_id: { [Op.in]: junkCompIds } } });
    await Attendance.destroy({ where: { company_id: { [Op.in]: junkCompIds } } });
    await CompanyLocation.destroy({ where: { company_id: { [Op.in]: junkCompIds } } });
    await WorkSchedule.destroy({ where: { company_id: { [Op.in]: junkCompIds } } });
    await EmploymentRecord.destroy({ where: { company_id: { [Op.in]: junkCompIds } } });
    await Company.destroy({ where: { id: { [Op.in]: junkCompIds } } });
    console.log(`Successfully purged ${junkCompIds.length} junk companies.`);
  }

  if (junkUserIds.length > 0) {
    await AttendanceCorrectionRequest.destroy({ where: { user_id: { [Op.in]: junkUserIds } } });
    await Attendance.destroy({ where: { user_id: { [Op.in]: junkUserIds } } });
    await LeaveRequest.destroy({ where: { user_id: { [Op.in]: junkUserIds } } });
    await EmploymentRecord.destroy({ where: { user_id: { [Op.in]: junkUserIds } } });
    await Application.destroy({ where: { user_id: { [Op.in]: junkUserIds } } });
    await UserRole.destroy({ where: { user_id: { [Op.in]: junkUserIds } } });
    await User.destroy({ where: { id: { [Op.in]: junkUserIds } } });
    console.log(`Successfully purged ${junkUserIds.length} junk users.`);
  }

  // Ensure admin user exists
  let admin = await User.findOne({ where: { email: "test@example.com" } });
  if (!admin) {
    admin = await User.findOne();
  }

  // Seed realistic companies if total is below 12
  const currentCompanyCount = await Company.count();
  console.log(`Current clean companies in DB: ${currentCompanyCount}`);

  if (currentCompanyCount < 10 && admin) {
    console.log("Seeding authentic Cambodian & regional companies...");
    const sampleCompanies = [
      {
        name: "Smart Axiata Co., Ltd",
        industry: "Telecommunications",
        city: "Phnom Penh",
        country: "Cambodia",
        company_size: "500+",
        website: "https://www.smart.com.kh",
        email: "careers@smart.com.kh",
        phone: "+855 10 200 888",
        status: "ACTIVE",
        owner_id: admin.id,
      },
      {
        name: "ABA Bank (Advanced Bank of Asia)",
        industry: "Banking & Finance",
        city: "Phnom Penh",
        country: "Cambodia",
        company_size: "500+",
        website: "https://www.ababank.com",
        email: "recruitment@ababank.com",
        phone: "+855 23 225 333",
        status: "ACTIVE",
        owner_id: admin.id,
      },
      {
        name: "Chip Mong Group",
        industry: "Conglomerate & Retail",
        city: "Phnom Penh",
        country: "Cambodia",
        company_size: "500+",
        website: "https://www.chipmong.com",
        email: "hr@chipmong.com",
        phone: "+855 23 888 168",
        status: "ACTIVE",
        owner_id: admin.id,
      },
      {
        name: "Wing Bank (Cambodia) Plc",
        industry: "Fintech & Banking",
        city: "Phnom Penh",
        country: "Cambodia",
        company_size: "201-500",
        website: "https://www.wingmoney.com",
        email: "jobs@wingmoney.com",
        phone: "+855 23 999 989",
        status: "ACTIVE",
        owner_id: admin.id,
      },
      {
        name: "Khmer Enterprise",
        industry: "Business Development",
        city: "Phnom Penh",
        country: "Cambodia",
        company_size: "51-200",
        website: "https://www.khmerenterprise.info",
        email: "contact@khmerenterprise.info",
        phone: "+855 23 900 855",
        status: "ACTIVE",
        owner_id: admin.id,
      },
      {
        name: "CodeCraft Studios",
        industry: "Software & Digital Products",
        city: "Phnom Penh",
        country: "Cambodia",
        company_size: "11-50",
        website: "https://codecraft.io",
        email: "hello@codecraft.io",
        phone: "+855 12 345 678",
        status: "ACTIVE",
        owner_id: admin.id,
      },
      {
        name: "Nexus Logistics Express",
        industry: "Supply Chain & Delivery",
        city: "Siem Reap",
        country: "Cambodia",
        company_size: "51-200",
        website: "https://nexuslogistics.kh",
        email: "ops@nexuslogistics.kh",
        phone: "+855 63 963 888",
        status: "ACTIVE",
        owner_id: admin.id,
      },
      {
        name: "Global Quick Cash Agency",
        industry: "Financial Services",
        city: "Phnom Penh",
        country: "Cambodia",
        company_size: "1-10",
        website: "https://quickcash-unverified.net",
        email: "fastmoney@quickcash.net",
        phone: "+855 99 000 111",
        status: "SUSPENDED",
        owner_id: admin.id,
      },
      {
        name: "Horizon Creative Agency",
        industry: "Design & Marketing",
        city: "Phnom Penh",
        country: "Cambodia",
        company_size: "11-50",
        website: "https://horizonagency.com",
        email: "hire@horizonagency.com",
        phone: "+855 23 456 789",
        status: "PENDING",
        owner_id: admin.id,
      },
    ];

    for (const compData of sampleCompanies) {
      const created = await Company.create(compData);

      if (compData.status === "ACTIVE") {
        await Job.create({
          company_id: created.id,
          title: `Senior Full Stack Developer`,
          description: `Join ${compData.name} to design and build mission-critical web applications with React, Node.js, and PostgreSQL.`,
          employment_type: "FULL_TIME",
          location: `${compData.city}, Cambodia`,
          salary_min: 1500,
          salary_max: 2800,
          currency: "USD",
          status: "PUBLISHED",
        });

        await Job.create({
          company_id: created.id,
          title: `UI/UX Product Designer`,
          description: `Create intuitive and beautiful user journeys for web and mobile platforms in ${compData.industry}.`,
          employment_type: "FULL_TIME",
          location: `${compData.city}, Cambodia`,
          salary_min: 1000,
          salary_max: 2000,
          currency: "USD",
          status: "PUBLISHED",
        });
      }
    }
  }

  const finalCounts = {
    users: await User.count(),
    companies: await Company.count(),
    jobs: await Job.count(),
    applications: await Application.count(),
    employments: await EmploymentRecord.count(),
  };

  console.log("Database status now:", finalCounts);
  process.exit(0);
}

seedRealistic().catch((e) => {
  console.error("Seed error:", e);
  process.exit(1);
});
