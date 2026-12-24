// test_security_audit_flow.js
// Dedicated Phase 8 Security & Audit Hardening Integration Test Suite
require("dotenv").config();
const bcrypt = require("bcryptjs");
const { User, Role, UserRole, Company, AuditLog } = require("./src/models");

const BASE = `http://127.0.0.1:${process.env.PORT || 5001}/api`;

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    throw new Error(message);
  }
  console.log(`✓ PASS: ${message}`);
}

const sleep = (ms = 200) => new Promise((r) => setTimeout(r, ms));

async function api(path, options = {}) {
  const res = await fetch(BASE + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

(async () => {
  console.log("\n==================================================");
  console.log("RUNNING SECURITY & AUDIT HARDENING TEST SUITE");
  console.log("==================================================\n");

  try {
    const timestamp = Date.now();
    const rawPassword = "Password123!";
    const passwordHash = await bcrypt.hash(rawPassword, 10);

    const employerRole = await Role.findOne({ where: { name: "EMPLOYER" } });
    const seekerRole = await Role.findOne({ where: { name: "JOB_SEEKER" } });

    // 1. Create two separate companies with different owners
    const ownerA = await User.create({
      first_name: "OwnerA",
      last_name: "Audit",
      email: `ownera_${timestamp}@example.com`,
      password_hash: passwordHash,
    });
    await UserRole.create({ user_id: ownerA.id, role_id: employerRole.id });

    const ownerB = await User.create({
      first_name: "OwnerB",
      last_name: "Audit",
      email: `ownerb_${timestamp}@example.com`,
      password_hash: passwordHash,
    });
    await UserRole.create({ user_id: ownerB.id, role_id: employerRole.id });

    const seekerA = await User.create({
      first_name: "EmpA",
      last_name: "Audit",
      email: `empa_${timestamp}@example.com`,
      password_hash: passwordHash,
    });
    await UserRole.create({ user_id: seekerA.id, role_id: seekerRole.id });

    const companyA = await Company.create({
      owner_id: ownerA.id,
      name: `Company A ${timestamp}`,
      status: "ACTIVE",
    });

    const companyB = await Company.create({
      owner_id: ownerB.id,
      name: `Company B ${timestamp}`,
    });

    // ----------------------------------------------------
    // TEST 1: Authentication Hardening (401s)
    // ----------------------------------------------------
    console.log("\n--- TEST 1: Authentication Hardening ---");

    // Unauthenticated request
    let res = await api(`/audit/company/${companyA.id}`);
    assert(res.status === 401, "Unauthenticated request to audit endpoint returns 401 Unauthorized");

    // Invalid JWT token
    res = await api(`/audit/company/${companyA.id}`, {
      headers: { Authorization: "Bearer invalid.jwt.token" },
    });
    assert(res.status === 401, "Invalid JWT token returns 401 Unauthorized");

    // Malformed Authorization header
    res = await api(`/audit/company/${companyA.id}`, {
      headers: { Authorization: "Basic notatoken" },
    });
    assert(res.status === 401, "Malformed Authorization header returns 401 Unauthorized");

    // ----------------------------------------------------
    // TEST 2: Login Audit Logging & Password Protection
    // ----------------------------------------------------
    console.log("\n--- TEST 2: Login Audit Events & Sanitization ---");

    // Login with wrong password -> triggers LOGIN_FAILED
    const badLoginRes = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: ownerA.email, password: "WrongPassword999!" }),
    });
    assert(badLoginRes.status === 401, "Invalid credentials rejected with 401");
    await sleep();

    // Verify LOGIN_FAILED audit log exists and credentials are sanitized
    const failedLog = await AuditLog.findOne({
      where: { action: "LOGIN_FAILED" },
      order: [["created_at", "DESC"]],
    });
    assert(failedLog !== null, "LOGIN_FAILED event is recorded in audit_logs");
    assert(failedLog.metadata?.email === ownerA.email, "Failed login records attempt identifier");
    assert(!failedLog.metadata?.password || failedLog.metadata?.password === "[REDACTED]", "Password is strictly omitted or redacted in failed login metadata");

    // Login successfully -> triggers LOGIN_SUCCESS
    const loginARes = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: ownerA.email, password: rawPassword }),
    });
    assert(loginARes.status === 200, "OwnerA login succeeds with 200");
    const tokenA = loginARes.data.data.token;
    const authHeadersA = { Authorization: `Bearer ${tokenA}` };
    await sleep();

    const successLog = await AuditLog.findOne({
      where: { action: "LOGIN_SUCCESS", actor_user_id: ownerA.id },
      order: [["created_at", "DESC"]],
    });
    assert(successLog !== null, "LOGIN_SUCCESS event recorded for OwnerA");
    assert(!successLog.metadata?.password, "Password is not stored in login metadata");

    // OwnerB login
    const loginBRes = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: ownerB.email, password: rawPassword }),
    });
    const tokenB = loginBRes.data.data.token;
    const authHeadersB = { Authorization: `Bearer ${tokenB}` };

    // SeekerA login
    const loginSeekerRes = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: seekerA.email, password: rawPassword }),
    });
    const tokenSeeker = loginSeekerRes.data.data.token;
    const authHeadersSeeker = { Authorization: `Bearer ${tokenSeeker}` };

    // ----------------------------------------------------
    // TEST 3: Authorization & Tenant Isolation for Audit Logs
    // ----------------------------------------------------
    console.log("\n--- TEST 3: Authorization & Tenant Isolation ---");

    // Job seeker accessing Company A audit logs -> 403 Forbidden
    res = await api(`/audit/company/${companyA.id}`, { headers: authHeadersSeeker });
    assert(res.status === 403, "Job seeker without audit.view is forbidden from viewing audit logs (403)");

    // OwnerB accessing Company A audit logs -> 403 Forbidden
    res = await api(`/audit/company/${companyA.id}`, { headers: authHeadersB });
    assert(res.status === 403, "OwnerB (cross-company employer) cannot view Company A audit logs (403)");

    // OwnerA accessing Company A audit logs -> 200 OK
    res = await api(`/audit/company/${companyA.id}`, { headers: authHeadersA });
    assert(res.status === 200, "OwnerA (company owner) can view Company A audit logs (200)");
    assert(Array.isArray(res.data.data), "Audit logs data is returned as an array");
    assert(res.data.pagination && res.data.pagination.page === 1, "Audit logs return pagination structure");

    // ----------------------------------------------------
    // TEST 4: Mutations & Scoped Audit Trail
    // ----------------------------------------------------
    console.log("\n--- TEST 4: Company Mutation & Audit Event Generation ---");

    const updateRes = await api(`/companies/${companyA.id}`, {
      method: "PUT",
      headers: authHeadersA,
      body: JSON.stringify({ description: "Updated by the audit test" }),
    });
    assert(updateRes.status === 200, "OwnerA updates Company A (200)");

    const crossUpdateRes = await api(`/companies/${companyA.id}`, {
      method: "PUT",
      headers: authHeadersB,
      body: JSON.stringify({ description: "Hacked" }),
    });
    assert(crossUpdateRes.status === 403, "Cross-company update blocked with 403 Forbidden");
    await sleep();

    const companyALogsRes = await api(`/audit/company/${companyA.id}?action=COMPANY_UPDATED`, {
      headers: authHeadersA,
    });
    assert(companyALogsRes.status === 200, "OwnerA fetches filtered audit logs for COMPANY_UPDATED");
    const updateLogs = companyALogsRes.data.data.filter((l) => l.entity_id === companyA.id);
    assert(updateLogs.length === 1, "Exactly one COMPANY_UPDATED log recorded (blocked attempt is not logged as an update)");
    assert(updateLogs[0].actor_user_id === ownerA.id, "Audit log records OwnerA as actor");

    const companyBLogsRes = await api(`/audit/company/${companyB.id}`, {
      headers: authHeadersB,
    });
    assert(companyBLogsRes.status === 200, "OwnerB fetches Company B audit logs");
    const leakedLog = companyBLogsRes.data.data.find((l) => l.entity_id === companyA.id);
    assert(!leakedLog, "Company B audit logs contain NO records from Company A (Strict Tenant Isolation)");

    // ----------------------------------------------------
    // TEST 5: Input Security & Error Sanitization (No SQL/Stack leak)
    // ----------------------------------------------------
    console.log("\n--- TEST 5: Input Security & Error Sanitization ---");

    // Non-UUID parameter rejected cleanly with 400 Bad Request
    const invalidUuidRes = await api("/audit/company/not-a-valid-uuid", {
      headers: authHeadersA,
    });
    assert(invalidUuidRes.status === 400, "Invalid UUID parameter returns 400 Bad Request");
    assert(
      !invalidUuidRes.data.stack && !JSON.stringify(invalidUuidRes.data).includes("SequelizeDatabaseError"),
      "Response does not leak SequelizeDatabaseError or server stack traces"
    );

    console.log("\n==================================================");
    console.log("✓ ALL SECURITY & AUDIT TESTS PASSED SUCCESSFULLY");
    console.log("==================================================");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ TEST SUITE FAILED WITH ERROR:", error);
    process.exit(1);
  }
})();
