// run_all_tests.js
const { spawnSync } = require("child_process");
const path = require("path");

const testSuites = [
  "test_master_lifecycle.js",
  "test_hiring_flow.js",
  "test_interview_flow.js",
  "test_analytics_flow.js",
  "test_notification_flow.js",
  "test_cors_security.js",
  "test_security_audit_flow.js",
  "test_email_flow.js",
  "test_v1_production_readiness.js",
  "test_admin_job_management.js",
  "test_security_remediation_suite.js",
  "test_auth_security.js",
  "test_company_admin_v1.js",
  "test_employer_recruitment_flow.js",
  "test_job_seeker_flow.js",
  "test_public_privacy.js",
  "test_core_features.js",
  "test_feedback.js",
  "test_fresh_database.js",
];


console.log("==================================================");
console.log(`RUNNING FULL REGRESSION SUITE (${testSuites.length} SUITES)`);
console.log("==================================================\n");

let passed = 0;
let failed = 0;

for (const suite of testSuites) {
  const filePath = path.join(__dirname, suite);
  console.log(`\n▶ [RUNNING] ${suite}...`);
  const result = spawnSync("node", [filePath], {
    stdio: "inherit",
    env: process.env,
  });

  if (result.status === 0) {
    console.log(`✓ [PASSED] ${suite}`);
    passed++;
  } else {
    console.error(`❌ [FAILED] ${suite} with exit code ${result.status}`);
    failed++;
    process.exit(1);
  }
}

console.log("\n==================================================");
console.log(`ALL ${passed} TEST SUITES PASSED (0 FAILURES)`);
console.log("==================================================");
process.exit(0);
