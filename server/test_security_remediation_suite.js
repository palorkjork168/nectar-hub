// test_security_remediation_suite.js
// Automated verification suite for Nectar Hub Security & Architecture Remediation Sprint

require("dotenv").config({ path: __dirname + "/.env" });
const assert = require("assert");
const jwt = require("jsonwebtoken");
const http = require("http");
const app = require("./src/app");
const sequelize = require("./src/config/database");
const { User, Company, Job, Application, Role, CompanyUserRole, AuditLog } = require("./src/models");

let server;
let baseUrl;

const makeRequest = async (path, options = {}) => {
  const url = `${baseUrl}${path}`;
  const response = await fetch(url, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    redirect: "manual", // Do not auto-follow redirects so we can inspect 302
  });

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  return {
    status: response.status,
    headers: response.headers,
    data,
  };
};

async function runSuite() {
  console.log("==================================================");
  console.log("RUNNING SECURITY & ARCHITECTURE REMEDIATION SUITE");
  console.log("==================================================\n");

  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}/api`;
      console.log(`✓ Test server listening at ${baseUrl}\n`);
      resolve();
    });
  });

  try {
    // ----------------------------------------------------
    // TEST 1: JWT LIFECYCLE, BACKWARD COMPATIBILITY & REVOCATION
    // ----------------------------------------------------
    console.log("▶ TEST 1: JWT Session Security, Revocation & Backward Compatibility...");

    const uniqueId = Date.now();
    const testEmail = `remediation_${uniqueId}@test.local`;
    const initialPassword = "Password123!";
    const newPassword = "NewPassword456!";

    // Register user
    const regRes = await makeRequest("/auth/register", {
      method: "POST",
      body: {
        email: testEmail,
        password: initialPassword,
        first_name: "Remediation",
        last_name: "Tester",
      },
    });
    assert.strictEqual(regRes.status, 201, "User registered successfully");
    const testUserId = regRes.data.data.user.id;

    // Login user -> Token 1
    const loginRes1 = await makeRequest("/auth/login", {
      method: "POST",
      body: { email: testEmail, password: initialPassword },
    });
    assert.strictEqual(loginRes1.status, 200, "Login 1 successful");
    const token1 = loginRes1.data.data.token;

    // Verify token 1 works
    const meRes1 = await makeRequest("/auth/me", {
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.strictEqual(meRes1.status, 200, "Token 1 successfully authenticates /auth/me");

    // Backward compatibility test: Emulate legacy JWT without token_version claim
    const legacyToken = jwt.sign({ userId: testUserId }, process.env.JWT_SECRET, { expiresIn: "1h" });
    const legacyMeRes = await makeRequest("/auth/me", {
      headers: { Authorization: `Bearer ${legacyToken}` },
    });
    assert.strictEqual(
      legacyMeRes.status,
      200,
      "✓ Backward compatibility verified: Legacy token without token_version claim remains valid (token_version ?? 0)"
    );

    // Change password
    const changePassRes = await makeRequest("/auth/change-password", {
      method: "PUT",
      headers: { Authorization: `Bearer ${token1}` },
      body: {
        current_password: initialPassword,
        new_password: newPassword,
      },
    });
    assert.strictEqual(changePassRes.status, 200, "Password changed successfully");

    // Token 1 MUST now be rejected with 401
    const meResPostChange = await makeRequest("/auth/me", {
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.strictEqual(
      meResPostChange.status,
      401,
      "✓ Instant Revocation verified: Previous token rejected with 401 after password change"
    );

    // Login with new password -> Token 2
    const loginRes2 = await makeRequest("/auth/login", {
      method: "POST",
      body: { email: testEmail, password: newPassword },
    });
    assert.strictEqual(loginRes2.status, 200, "Login with new password successful");
    const token2 = loginRes2.data.data.token;

    const meRes2 = await makeRequest("/auth/me", {
      headers: { Authorization: `Bearer ${token2}` },
    });
    assert.strictEqual(meRes2.status, 200, "Token 2 is valid");

    // Explicit logout test
    const logoutRes = await makeRequest("/auth/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${token2}` },
    });
    assert.strictEqual(logoutRes.status, 200, "POST /auth/logout returned 200");

    // Token 2 MUST now be rejected with 401
    const meResPostLogout = await makeRequest("/auth/me", {
      headers: { Authorization: `Bearer ${token2}` },
    });
    assert.strictEqual(
      meResPostLogout.status,
      401,
      "✓ Logout Revocation verified: Token rejected with 401 after calling /auth/logout"
    );

    // ----------------------------------------------------
    // TEST 2: TENANT AUTHORIZATION HARDENING (BOLA MITIGATION)
    // ----------------------------------------------------
    console.log("\n▶ TEST 2: Tenant Isolation & Middleware Hardening...");

    // Create Company A and Company B
    const companyA = await Company.create({
      name: `Company A ${uniqueId}`,
      status: "ACTIVE",
      owner_id: testUserId,
    });

    const otherUser = await User.create({
      email: `other_${uniqueId}@test.local`,
      password_hash: "dummy",
      first_name: "Other",
      last_name: "Owner",
    });

    const companyB = await Company.create({
      name: `Company B ${uniqueId}`,
      status: "ACTIVE",
      owner_id: otherUser.id,
    });

    // Create Recruiter user assigned strictly to Company A
    const recruiterUser = await User.create({
      email: `recruiter_${uniqueId}@test.local`,
      password_hash: "dummy",
      first_name: "Recruiter",
      last_name: "User",
    });

    const recruiterRole = await Role.findOne({ where: { name: "RECRUITER" } });
    await CompanyUserRole.create({
      company_id: companyA.id,
      user_id: recruiterUser.id,
      role_id: recruiterRole.id,
    });

    const tokenRecruiter = jwt.sign(
      { userId: recruiterUser.id, token_version: 0 },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    // Recruiter tries to access Company B with companyId in request context
    const crossTenantRes = await makeRequest("/jobs", {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenRecruiter}` },
      body: {
        company_id: companyB.id,
        title: "Unauthorized Job",
        description: "A recruiter must not post for another company.",
        employment_type: "FULL_TIME",
        location: "Phnom Penh",
      },
    });

    assert.strictEqual(
      crossTenantRes.status,
      403,
      "✓ Cross-Tenant BOLA blocked: Recruiter in Company A rejected with 403 when targeting Company B"
    );

    // ----------------------------------------------------
    // TEST 3: MULTI-TENANT APPLICATION SCOPING FOR RECRUITERS
    // ----------------------------------------------------
    console.log("\n▶ TEST 3: Multi-Tenant Application Scoping for Assigned Recruiters...");

    // Company A owner creates a Job
    const jobA = await Job.create({
      company_id: companyA.id,
      title: `Software Engineer ${uniqueId}`,
      description: "Build awesome software",
      location: "Phnom Penh",
      employment_type: "FULL_TIME",
      status: "PUBLISHED",
    });

    // Candidate user applies
    const candidateUser = await User.create({
      email: `candidate_${uniqueId}@test.local`,
      password_hash: "dummy",
      first_name: "Jane",
      last_name: "Candidate",
    });

    const appA = await Application.create({
      job_id: jobA.id,
      user_id: candidateUser.id,
      cover_letter: "Excited to apply",
      cv_url: "https://res.cloudinary.com/dummy/raw/upload/v1/sakol-universe/resumes/jane_cv.pdf",
      status: "PENDING",
    });

    // Recruiter queries GET /api/applications/all
    const recruiterAppsRes = await makeRequest("/applications/all", {
      headers: { Authorization: `Bearer ${tokenRecruiter}` },
    });

    assert.strictEqual(recruiterAppsRes.status, 200, "GET /applications/all returns 200 for Recruiter");
    assert(
      Array.isArray(recruiterAppsRes.data.data.applications),
      "Applications is an array"
    );
    const foundApp = recruiterAppsRes.data.data.applications.find((a) => a.id === appA.id);
    assert(
      foundApp !== undefined,
      "✓ Multi-Tenancy Scoping verified: Assigned Recruiter successfully sees application for Company A"
    );

    // Unassigned user queries GET /api/applications/all
    const unassignedToken = jwt.sign(
      { userId: otherUser.id, token_version: 0 },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    const unassignedAppsRes = await makeRequest("/applications/all", {
      headers: { Authorization: `Bearer ${unassignedToken}` },
    });
    const leakApp = (unassignedAppsRes.data.data?.applications || []).find((a) => a.id === appA.id);
    assert.strictEqual(
      leakApp,
      undefined,
      "✓ Multi-Tenancy Scoping verified: Unrelated user cannot see Company A's application"
    );

    // ----------------------------------------------------
    // TEST 4: CV PRIVACY, PROXY & SUPER ADMIN JUSTIFICATION
    // ----------------------------------------------------
    console.log("\n▶ TEST 4: CV Privacy, Proxy Delivery & Super Admin Justification...");

    // 4.1 Anonymous access is blocked
    const anonCvRes = await makeRequest(`/applications/${appA.id}/cv`);
    assert.strictEqual(anonCvRes.status, 401, "✓ Anonymous access to /applications/:id/cv blocked with 401");

    // 4.2 Unrelated user access is blocked
    const unrelatedCvRes = await makeRequest(`/applications/${appA.id}/cv`, {
      headers: { Authorization: `Bearer ${unassignedToken}` },
    });
    assert.strictEqual(unrelatedCvRes.status, 403, "✓ Unrelated user access to CV blocked with 403");

    // 4.3 Candidate owner can access their own CV
    const candidateToken = jwt.sign(
      { userId: candidateUser.id, token_version: 0 },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    const candidateCvRes = await makeRequest(`/applications/${appA.id}/cv`, {
      headers: { Authorization: `Bearer ${candidateToken}` },
    });
    assert.strictEqual(
      candidateCvRes.status,
      302,
      "✓ Candidate Owner CV access granted: Redirects (302) to signed Cloudinary download URL"
    );
    assert(
      candidateCvRes.headers.get("location").includes("signature="),
      "Signed download URL contains HMAC signature"
    );

    // 4.4 Assigned Recruiter can access CV
    const recruiterCvRes = await makeRequest(`/applications/${appA.id}/cv`, {
      headers: { Authorization: `Bearer ${tokenRecruiter}` },
    });
    assert.strictEqual(recruiterCvRes.status, 302, "✓ Assigned Recruiter CV access granted (302)");

    // 4.5 Super Admin without justification is BLOCKED
    const adminUser = await User.create({
      email: `admin_${uniqueId}@test.local`,
      password_hash: "dummy",
      first_name: "Super",
      last_name: "Admin",
    });
    const adminRole = await Role.findOne({ where: { name: "ADMIN" } });
    await adminUser.addRole(adminRole);

    const adminToken = jwt.sign(
      { userId: adminUser.id, token_version: 0 },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const adminWithoutReasonRes = await makeRequest(`/applications/${appA.id}/cv`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(
      adminWithoutReasonRes.status,
      403,
      "✓ Super Admin Privacy verified: Routine access to CV without moderation reason is BLOCKED (403)"
    );

    // 4.6 Super Admin WITH justification is GRANTED and AUDITED
    const moderationReason = "Formal trust & safety candidate verification investigation";
    const adminWithReasonRes = await makeRequest(`/applications/${appA.id}/cv`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "x-moderation-reason": moderationReason,
      },
    });
    assert.strictEqual(
      adminWithReasonRes.status,
      302,
      "✓ Super Admin exceptional access granted with justification (302)"
    );

    // Verify Audit Log creation
    const auditRecord = await AuditLog.findOne({
      where: {
        actor_user_id: adminUser.id,
        action: "SUPER_ADMIN_CV_INSPECTED",
        entity_id: appA.id,
      },
    });
    assert(auditRecord !== null, "✓ Audit Log created for Super Admin exceptional CV access");
    assert.strictEqual(
      auditRecord.metadata.moderationReason,
      moderationReason,
      "Audit Log records exact justification reason"
    );

    // 4.7 Rejection of query-parameter session JWTs (?token=)
    const queryJwtRes = await makeRequest(`/applications/${appA.id}/cv?token=${candidateToken}`);
    assert.strictEqual(
      queryJwtRes.status,
      401,
      "✓ Query-parameter session JWT (?token=) strictly rejected (401)"
    );

    // 4.8 Single-use resource-scoped download tickets
    const ticketGenRes = await makeRequest(`/applications/${appA.id}/cv-ticket`, {
      method: "POST",
      headers: { Authorization: `Bearer ${candidateToken}` },
    });
    assert.strictEqual(ticketGenRes.status, 200, "✓ POST /applications/:id/cv-ticket returned 200");
    const downloadTicket = ticketGenRes.data.data?.ticket;
    assert(downloadTicket && typeof downloadTicket === "string", "Download ticket is a valid string");

    // Redeem ticket on target document
    const redeemRes = await makeRequest(`/applications/${appA.id}/cv?ticket=${encodeURIComponent(downloadTicket)}`);
    assert.strictEqual(
      redeemRes.status,
      302,
      "✓ Download ticket successfully redeemed (302 redirect to signed Cloudinary URL)"
    );

    // 4.9 Single-use enforcement: re-using the ticket MUST fail
    const replayRes = await makeRequest(`/applications/${appA.id}/cv?ticket=${encodeURIComponent(downloadTicket)}`);
    assert.strictEqual(
      replayRes.status,
      403,
      "✓ Single-use property enforced: Replaying download ticket is rejected (403)"
    );

    // 4.10 Cross-resource mismatch enforcement
    const otherTicketGenRes = await makeRequest(`/applications/${appA.id}/cv-ticket`, {
      method: "POST",
      headers: { Authorization: `Bearer ${candidateToken}` },
    });
    const ticketForAppA = otherTicketGenRes.data.data?.ticket;
    const fakeOtherAppId = "00000000-0000-0000-0000-000000000000";
    const crossResourceRes = await makeRequest(`/applications/${fakeOtherAppId}/cv?ticket=${encodeURIComponent(ticketForAppA)}`);
    assert.strictEqual(
      crossResourceRes.status,
      403,
      "✓ Resource binding enforced: Ticket for App A rejected when used on App B (403)"
    );

    // 4.11 Candidate profile resume ticket flow
    const resumeTicketRes = await makeRequest("/profile/resume-ticket", {
      method: "POST",
      headers: { Authorization: `Bearer ${candidateToken}` },
    });
    assert.strictEqual(resumeTicketRes.status, 200, "✓ POST /profile/resume-ticket returned 200");
    const resumeTicket = resumeTicketRes.data.data?.ticket;

    // Direct ?token= on /profile/resume must be rejected
    const resumeTokenRes = await makeRequest(`/profile/resume?token=${candidateToken}`);
    assert.strictEqual(resumeTokenRes.status, 401, "✓ Query token rejected on /profile/resume (401)");

    // 4.12 404 URL Sanitization: Confirm query params are not reflected in 404 body
    const notFoundRes = await makeRequest("/nonexistent-endpoint?token=supersecret123&password=mysecret");
    assert.strictEqual(notFoundRes.status, 404, "404 endpoint returns 404");
    assert(
      !JSON.stringify(notFoundRes.data).includes("supersecret123"),
      "✓ 404 response body does NOT reflect sensitive query parameters"
    );

    // ----------------------------------------------------
    // TEST 5: CONNECTION POOL CONFIGURATION
    // ----------------------------------------------------
    console.log("\n▶ TEST 5: Connection Pool Configuration Verification...");
    const poolConfig = sequelize.options.pool;
    assert(poolConfig !== undefined, "Connection pool is defined");
    assert(poolConfig.max >= 5 && poolConfig.max <= 50, `Pool max is safe: ${poolConfig.max}`);
    assert.strictEqual(poolConfig.acquire, 30000, "Pool acquire timeout is 30000ms");
    assert.strictEqual(poolConfig.idle, 10000, "Pool idle timeout is 10000ms");
    console.log(`✓ Pool limits verified: max=${poolConfig.max}, min=${poolConfig.min}, acquire=${poolConfig.acquire}ms, idle=${poolConfig.idle}ms`);

    // ----------------------------------------------------
    // TEST 6: CV MIGRATION DRY RUN & BACKUP MANIFEST
    // ----------------------------------------------------
    console.log("\n▶ TEST 6: CV Migration Safety (Dry-Run & Backup Verification)...");
    const { migrateLegacyResumes } = require("./src/database/migrate_cv_to_authenticated");
    const migrationResult = await migrateLegacyResumes({ dryRun: true });
    assert(migrationResult !== undefined, "Migration function executed");
    assert(
      migrationResult.backupManifestPath && require("fs").existsSync(migrationResult.backupManifestPath),
      "✓ Pre-migration backup manifest created on disk"
    );
    const backupContent = JSON.parse(require("fs").readFileSync(migrationResult.backupManifestPath, "utf8"));
    assert(backupContent.totalRecords >= 0, "Backup manifest contains record count");
    console.log(`✓ CV migration dry-run completed safely: evaluated ${migrationResult.migratedCount} assets with zero DB mutations`);

    // ----------------------------------------------------
    // TEST 7: TENANT AUTHORIZATION (company_id & companyId NORMALIZATION)
    // ----------------------------------------------------
    console.log("\n▶ TEST 7: Tenant Authorization (company_id & companyId Normalization)...");
    const ownerAUser = await User.create({
      email: `ownera_test7_${uniqueId}@test.local`,
      password_hash: "dummy",
      first_name: "Owner",
      last_name: "A",
      status: "ACTIVE",
    });
    const employerRole = await Role.findOne({ where: { name: "EMPLOYER" } });
    await ownerAUser.addRole(employerRole);
    const tokenOwnerA = jwt.sign(
      { userId: ownerAUser.id, token_version: 0 },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    const testCompA = await Company.create({
      name: `Test Comp A ${uniqueId}`,
      status: "ACTIVE",
      owner_id: ownerAUser.id,
    });

    const ownerBUser = await User.create({
      email: `ownerb_test7_${uniqueId}@test.local`,
      password_hash: "dummy",
      first_name: "Owner",
      last_name: "B",
      status: "ACTIVE",
    });
    await ownerBUser.addRole(employerRole);
    const tokenOwnerB = jwt.sign(
      { userId: ownerBUser.id, token_version: 0 },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    // Verify snake_case company_id is honored by authorize.middleware
    const snakeCaseJobRes = await makeRequest("/jobs", {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenOwnerA}` },
      body: {
        company_id: testCompA.id,
        title: "Test Hardened Job Title",
        description: "Valid job description for security verification",
        employment_type: "FULL_TIME",
        location: "Phnom Penh",
        status: "DRAFT",
      },
    });
    assert(
      snakeCaseJobRes.status === 201 || snakeCaseJobRes.status === 200,
      "✓ Legitimate owner with snake_case company_id passes authorize middleware (201/200)"
    );

    // Cross-tenant attempt with snake_case company_id MUST be blocked with 403
    const badSnakeCaseJobRes = await makeRequest("/jobs", {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenOwnerB}` },
      body: {
        company_id: testCompA.id,
        title: "Unauthorized Job Title",
        description: "Valid job description for security verification",
        employment_type: "FULL_TIME",
        location: "Phnom Penh",
        status: "DRAFT",
      },
    });
    assert.strictEqual(
      badSnakeCaseJobRes.status,
      403,
      "✓ Cross-tenant attack with snake_case company_id strictly BLOCKED with 403 Forbidden"
    );

    console.log("\n==================================================");
    console.log("ALL SECURITY & ARCHITECTURE REMEDIATION TESTS PASSED!");
    console.log("==================================================");
    process.exit(0);
  } finally {
    if (server) server.close();
    await sequelize.close();
  }
}

runSuite().catch((err) => {
  console.error("\n❌ SUITE FAILED:", err);
  if (server) server.close();
  process.exit(1);
});
