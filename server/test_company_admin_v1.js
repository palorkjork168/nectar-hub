const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const bcrypt = require("bcryptjs");
const sequelize = require("./src/config/database");
const {
  User,
  Company,
  Job,
  Application,
  Interview,
  Message,
  Role,
  UserRole,
} = require("./src/models");
const companyService = require("./src/services/company.service");
const jobService = require("./src/services/job.service");
const applicationService = require("./src/services/application.service");
const analyticsService = require("./src/services/analytics.service");

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${message}`);
    failed++;
  }
}

async function runTests() {
  console.log("\n=======================================================");
  console.log("   COMPANY ADMIN PORTAL V1 — BACKEND TEST SUITE");
  console.log("=======================================================\n");

  try {
    await sequelize.authenticate();
    console.log(" Database connected successfully.\n");

    // Setup / Ensure Roles
    const [employerRole] = await Role.findOrCreate({
      where: { name: "EMPLOYER" },
      defaults: { description: "Company Employer" },
    });
    const [seekerRole] = await Role.findOrCreate({
      where: { name: "JOB_SEEKER" },
      defaults: { description: "Job Seeker" },
    });

    const passwordHash = await bcrypt.hash("Password123!", 10);

    // Setup Test Users
    const [employerUser] = await User.findOrCreate({
      where: { email: "employer_v1_test@company.com" },
      defaults: {
        first_name: "Sarah",
        last_name: "Connor",
        password_hash: passwordHash,
        status: "ACTIVE",
      },
    });
    await UserRole.findOrCreate({
      where: { user_id: employerUser.id, role_id: employerRole.id },
    });

    const [candidateUser] = await User.findOrCreate({
      where: { email: "candidate_v1_test@gmail.com" },
      defaults: {
        first_name: "Somnang",
        last_name: "Tech",
        password_hash: passwordHash,
        status: "ACTIVE",
      },
    });
    await UserRole.findOrCreate({
      where: { user_id: candidateUser.id, role_id: seekerRole.id },
    });

    assert(employerUser !== null, `Found/Created test employer account (${employerUser.email})`);
    assert(candidateUser !== null, `Found/Created test candidate account (${candidateUser.email})`);

    // Clean prior test company if any
    const existingCompany = await Company.findOne({ where: { owner_id: employerUser.id } });
    let testCompany;
    if (!existingCompany) {
      testCompany = await Company.create({
        owner_id: employerUser.id,
        name: "Acme Innovations V1 Corp",
        business_registration_number: "ACME-REG-001",
        industry: "Technology",
        status: "ACTIVE",
      });
    } else {
      testCompany = existingCompany;
      await testCompany.update({
        name: "Acme Innovations V1 Corp",
        business_registration_number: "ACME-REG-001",
        status: "ACTIVE",
      });
    }

    // 1. Test Company Limits (Exactly ONE Primary Company per Admin)
    console.log("\n--- TEST 1: Company Isolation & Single Company Constraint ---");
    let duplicateThrew = false;
    try {
      await companyService.createCompany(employerUser.id, {
        name: "Second Company Attempt Ltd",
        business_registration_number: "DUP-12345",
      });
    } catch (err) {
      duplicateThrew = true;
      assert(err.statusCode === 400, `Prevented second company creation with 400 (${err.message})`);
    }
    assert(duplicateThrew, "Duplicate company registration blocked for single employer");

    // 2. Test Sensitive Re-verification Trigger on Edit
    console.log("\n--- TEST 2: Sensitive Edit Re-verification Trigger ---");
    await testCompany.update({ status: "ACTIVE" });
    assert(testCompany.status === "ACTIVE", "Company set to ACTIVE initially");

    const updatedComp = await companyService.updateCompany(testCompany.id, employerUser, {
      name: "Acme Innovations Renamed Corp",
    });
    assert(
      updatedComp.company.status === "PENDING",
      "Company name edit automatically reverted status to PENDING for Super Admin re-verification"
    );
    assert(
      updatedComp.requiresReVerification === true,
      "requiresReVerification flag returned true to controller"
    );

    // 3. Test Resubmit Endpoint
    console.log("\n--- TEST 3: Company Resubmission Workflow ---");
    await testCompany.update({
      status: "REJECTED",
      rejection_reason: "Certificate copy was illegible",
    });
    assert(testCompany.status === "REJECTED", "Company placed in REJECTED state");

    const resubmitted = await companyService.resubmitCompany(testCompany.id, employerUser, {
      business_registration_number: "ACME-REG-RENEWED-2026",
      business_registration_doc_url: "https://docs.acme.com/cert-verified.pdf",
    });
    assert(resubmitted.status === "PENDING", "Resubmitted company reset to PENDING");
    assert(resubmitted.rejection_reason === null, "Rejection reason cleared on resubmission");
    assert(resubmitted.resubmitted_at !== null, "resubmitted_at timestamp recorded");

    // Restore to ACTIVE for job and recruitment testing
    await testCompany.update({ status: "ACTIVE" });

    // 4. Test Job Posting Guard for Unapproved Companies
    console.log("\n--- TEST 4: Job Posting Unapproved Company Guard ---");
    await testCompany.update({ status: "PENDING" });
    let unapprovedJobThrew = false;
    try {
      await jobService.createJob(employerUser, {
        company_id: testCompany.id,
        title: "Unauthorized Job Posting",
        description: "This job should be blocked because company is pending verification",
        employment_type: "FULL_TIME",
        location: "Phnom Penh",
      });
    } catch (err) {
      unapprovedJobThrew = true;
      assert(err.statusCode === 403, `Blocked job creation for PENDING company with 403 (${err.message})`);
    }
    assert(unapprovedJobThrew, "Unapproved companies blocked from creating jobs");

    // Restore company to ACTIVE and test approved job creation
    await testCompany.update({ status: "ACTIVE" });
    const newJob = await jobService.createJob(employerUser, {
      company_id: testCompany.id,
      title: "Senior Full Stack Architect V1",
      department: "Core Engineering",
      vacancy_count: 2,
      workplace_type: "HYBRID",
      salary_type: "RANGE",
      salary_min: 2500,
      salary_max: 4000,
      salary_currency: "USD",
      pay_period: "MONTHLY",
      is_salary_visible: true,
      description: "Leading the recruitment platform architecture and scalable APIs.",
      employment_type: "FULL_TIME",
      location: "Phnom Penh, Cambodia",
      status: "PUBLISHED",
    });
    assert(newJob.id !== null, `Created job posting while ACTIVE: "${newJob.title}"`);
    assert(newJob.workplace_type === "HYBRID", "Saved workplace_type successfully");
    assert(newJob.vacancy_count === 2, "Saved vacancy_count successfully");

    // 5. Test Job Status Mutations (PAUSED, CLOSED, ARCHIVED)
    console.log("\n--- TEST 5: Job Status Mutations ---");
    const pausedJob = await jobService.updateJobStatus(newJob.id, employerUser, "PAUSED");
    assert(pausedJob.status === "PAUSED", "Successfully paused job");

    const reopenedJob = await jobService.updateJobStatus(newJob.id, employerUser, "PUBLISHED");
    assert(reopenedJob.status === "PUBLISHED", "Successfully reopened job to PUBLISHED");

    const archivedJob = await jobService.updateJobStatus(newJob.id, employerUser, "ARCHIVED");
    assert(archivedJob.status === "ARCHIVED", "Successfully archived job");
    assert(archivedJob.deleted_at !== null, "Recorded deleted_at soft-delete timestamp");

    // Restore company to ACTIVE and job to PUBLISHED for application tests
    await testCompany.update({ status: "ACTIVE" });
    await jobService.updateJobStatus(newJob.id, employerUser, "PUBLISHED");

    // 6. Test Application Submission with Candidate Snapshot
    console.log("\n--- TEST 6: Candidate Application & Snapshot Freezing ---");
    // Clean any prior application for this user/job
    await Application.destroy({ where: { job_id: newJob.id, user_id: candidateUser.id } });

    const application = await applicationService.applyForJob(newJob.id, candidateUser, {
      cover_letter: "I am passionate about building modern web architectures at Nectar Hub.",
      cv_url: "https://storage.nectarhub.com/resumes/somnang.pdf",
    });

    assert(application.id !== null, "Candidate application submitted successfully");
    assert(application.candidate_snapshot !== null, "candidate_snapshot frozen at submission time");
    assert(
      application.candidate_snapshot.name.includes("Somnang") || application.candidate_snapshot.email === candidateUser.email,
      `Captured candidate name snapshot: "${application.candidate_snapshot?.name}"`
    );
    assert(
      Array.isArray(application.timeline) && application.timeline[0].stage === "APPLIED",
      "Initialized stage timeline with APPLIED"
    );

    // 7. Test Stage Progression & Timeline Appending
    console.log("\n--- TEST 7: Stage Transitions & Timeline ---");
    const reviewedApp = await applicationService.updateApplicationStatus(
      application.id,
      employerUser,
      "REVIEWING",
      { notes: "Strong engineering background" }
    );
    assert(reviewedApp.status === "REVIEWING", "Moved application to REVIEWING");
    assert(reviewedApp.timeline.length === 2, "Timeline has 2 entries");

    const shortlistedApp = await applicationService.updateApplicationStatus(
      application.id,
      employerUser,
      "SHORTLISTED",
      { notes: "Passed initial technical screening" }
    );
    assert(shortlistedApp.status === "SHORTLISTED", "Moved application to SHORTLISTED");

    // Test rejection with note
    const rejectedApp = await applicationService.updateApplicationStatus(
      application.id,
      employerUser,
      "REJECTED",
      { rejection_reason: "Position put on hold" }
    );
    assert(rejectedApp.status === "REJECTED", "Moved application to REJECTED");
    assert(rejectedApp.rejection_reason === "Position put on hold", "Saved rejection reason");

    // Move back to INTERVIEW
    await application.update({ status: "INTERVIEW" });

    // 8. Test Application-Linked Messaging
    console.log("\n--- TEST 8: Application-Linked Messaging ---");
    const msg1 = await Message.create({
      application_id: application.id,
      sender_id: employerUser.id,
      recipient_id: candidateUser.id,
      content: "Hello Somnang, would you be available for an interview this Wednesday?",
    });
    assert(msg1.id !== null, "Employer sent message linked to application");

    const msg2 = await Message.create({
      application_id: application.id,
      sender_id: candidateUser.id,
      recipient_id: employerUser.id,
      content: "Yes, Wednesday 2 PM works great for me!",
    });
    assert(msg2.id !== null, "Candidate replied in application thread");

    // Verify application detail includes messages and interviews
    const fullApp = await applicationService.getApplicantDetails(application.id, employerUser);
    assert(fullApp.messages && fullApp.messages.length >= 2, "getApplicantDetails returns messages thread");

    // 9. Test Aggregated Recruitment Analytics & CSV Export
    console.log("\n--- TEST 9: Aggregated Recruitment Analytics & Export ---");
    const analytics = await analyticsService.getCompanyOverview(testCompany.id);
    assert(analytics.overview !== undefined, "Calculated company recruitment overview");
    assert(analytics.funnel !== undefined, "Calculated recruitment funnel");

    const { filename, csvContent } = await analyticsService.exportCompanyRecruitment(testCompany.id);
    assert(filename.endsWith(".csv"), `Generated export filename: ${filename}`);
    assert(csvContent.includes("Job Title"), "CSV includes Job Title column");
    assert(csvContent.includes("Total Applications"), "CSV includes Total Applications column");
    assert(!csvContent.includes("candidate_v1_test@gmail.com"), "Strict check: Candidate email/PII NOT in aggregated export");
    assert(!csvContent.includes("https://storage.nectarhub.com/resumes/"), "Strict check: Candidate CV links NOT in aggregated export");

    // Clean up test records
    await Message.destroy({ where: { application_id: application.id } });
    await Application.destroy({ where: { id: application.id } });
    await Job.destroy({ where: { id: newJob.id } });

    console.log("\n=======================================================");
    console.log(`   TEST RESULTS: ${passed} PASSED | ${failed} FAILED`);
    console.log("=======================================================\n");

    if (failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error("\nUnexpected test suite error:", err);
    process.exit(1);
  }
}

runTests();
