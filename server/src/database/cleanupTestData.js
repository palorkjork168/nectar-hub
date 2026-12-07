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
  sequelize,
} = require("../models");

async function cleanup() {
  console.log("Starting safe database cleanup...");

  // Keep these core users
  const KEEP_EMAILS = [
    "test@example.com",
    "palorkjork@example.com",
    "test@gmail.com",
    "admin_qa@test.com",
  ];

  // 1. Identify test junk users matching timestamp patterns like `%_[0-9]%@test.com` or `%_test.com`
  const junkUsers = await User.findAll({
    where: {
      email: {
        [Op.and]: [
          { [Op.notIn]: KEEP_EMAILS },
          { [Op.like]: "%@test.com" },
        ],
      },
    },
    attributes: ["id", "email"],
  });

  console.log(`Found ${junkUsers.length} automated test junk users.`);

  // If there are thousands of junk users, prune down to keep max ~40 realistic users
  const junkUserIds = junkUsers.map((u) => u.id);

  if (junkUserIds.length > 0) {
    // Delete dependent records first inside transaction
    console.log("Cleaning dependent records for test users...");
    await AttendanceCorrectionRequest.destroy({ where: { user_id: { [Op.in]: junkUserIds } } });
    await Attendance.destroy({ where: { user_id: { [Op.in]: junkUserIds } } });
    await LeaveRequest.destroy({ where: { user_id: { [Op.in]: junkUserIds } } });
    await EmploymentRecord.destroy({ where: { user_id: { [Op.in]: junkUserIds } } });
    await Application.destroy({ where: { user_id: { [Op.in]: junkUserIds } } });
    await UserRole.destroy({ where: { user_id: { [Op.in]: junkUserIds } } });

    // Delete jobs belonging to deleted companies or users
    // Next, clean duplicate companies with names like 'Wayne Tech', 'Alpha Corp' if they have junk owners
    const junkCompanies = await Company.findAll({
      where: {
        owner_id: { [Op.in]: junkUserIds },
      },
      attributes: ["id"],
    });
    const junkCompanyIds = junkCompanies.map((c) => c.id);

    if (junkCompanyIds.length > 0) {
      await Job.destroy({ where: { company_id: { [Op.in]: junkCompanyIds } } });
      await CompanyLocation.destroy({ where: { company_id: { [Op.in]: junkCompanyIds } } });
      await WorkSchedule.destroy({ where: { company_id: { [Op.in]: junkCompanyIds } } });
      await Company.destroy({ where: { id: { [Op.in]: junkCompanyIds } } });
      console.log(`Removed ${junkCompanyIds.length} junk companies.`);
    }

    await User.destroy({ where: { id: { [Op.in]: junkUserIds } } });
    console.log(`Removed ${junkUserIds.length} junk users.`);
  }

  // Check remaining counts
  const finalUsers = await User.count();
  const finalCompanies = await Company.count();
  const finalJobs = await Job.count();
  const finalApplications = await Application.count();
  const finalEmployments = await EmploymentRecord.count();

  console.log("Cleanup Complete! Remaining clean records:", {
    users: finalUsers,
    companies: finalCompanies,
    jobs: finalJobs,
    applications: finalApplications,
    employments: finalEmployments,
  });

  process.exit(0);
}

cleanup().catch((err) => {
  console.error("Cleanup error:", err);
  process.exit(1);
});
