// test_notification_flow.js
require("dotenv").config();
const assert = require("assert");

const BASE_URL = `http://127.0.0.1:${process.env.PORT || 5001}/api`;

async function apiRequest(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

async function runNotificationTestSuite() {
  console.log("==================================================");
  console.log("STARTING IN-APP NOTIFICATIONS E2E & SECURITY SUITE");
  console.log("==================================================\n");

  const timestamp = Date.now();
  const {
    User,
    Role,
    UserRole,
    Company,
    Job,
    Application,
    Interview,
    Notification,
    CompanyUserRole,
  } = require("./src/models");
  const bcrypt = require("bcryptjs");
  const passwordHash = await bcrypt.hash("Password123!", 10);

  // Sync Notification model safely
  await Notification.sync({ alter: true });
  console.log("✓ Notification model and database table verified.");

  // Roles
  const adminRole = await Role.findOne({ where: { name: "ADMIN" } });
  const employerRole = await Role.findOne({ where: { name: "EMPLOYER" } });
  const jobSeekerRole = await Role.findOne({ where: { name: "JOB_SEEKER" } });
  const recruiterRole = await Role.findOne({ where: { name: "RECRUITER" } });

  // 1. SETUP TEST ACTORS
  console.log("\n--- 1. Setting up Test Actors ---");
  async function createActor(prefix, roleRecord) {
    const email = `${prefix}_${timestamp}@test.com`;
    const [user] = await User.findOrCreate({
      where: { email },
      defaults: {
        first_name: prefix.toUpperCase(),
        last_name: "Tester",
        email,
        password_hash: passwordHash,
      },
    });
    if (roleRecord) {
      await UserRole.findOrCreate({
        where: { user_id: user.id, role_id: roleRecord.id },
      });
    }

    const loginRes = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password: "Password123!" }),
    });
    assert(loginRes.ok, `Login failed for ${email}`);
    return { user, token: loginRes.data.data.token, email };
  }

  const empA = await createActor("notif_emp_a", employerRole);
  const empB = await createActor("notif_emp_b", employerRole);
  const recruiterA = await createActor("notif_recruiter_a", jobSeekerRole);
  const candidateA = await createActor("notif_candidate_a", jobSeekerRole);

  console.log("✓ All 4 actors created and authenticated.");

  // 2. SETUP COMPANIES & ROLES
  console.log("\n--- 2. Setting up Companies & Roles ---");
  const compARes = await apiRequest("/companies", {
    method: "POST",
    headers: { Authorization: `Bearer ${empA.token}` },
    body: JSON.stringify({
      name: `Sakol Media ${timestamp}`,
      industry: "Technology",
      city: "Phnom Penh",
      country: "Cambodia",
    }),
  });
  assert(compARes.ok, "Company A created");
  const companyA = compARes.data.data.company;

  const compBRes = await apiRequest("/companies", {
    method: "POST",
    headers: { Authorization: `Bearer ${empB.token}` },
    body: JSON.stringify({
      name: `Delta Corp ${timestamp}`,
      industry: "Finance",
      city: "Siem Reap",
      country: "Cambodia",
    }),
  });
  assert(compBRes.ok, "Company B created");
  const companyB = compBRes.data.data.company;

  // Jobs can only be posted once an admin has approved the company
  await Company.update({ status: "ACTIVE" }, { where: { id: [companyA.id, companyB.id] } });

  // Assign Recruiter A in Company A
  await CompanyUserRole.create({
    user_id: recruiterA.user.id,
    company_id: companyA.id,
    role_id: recruiterRole.id,
    created_by: empA.user.id,
  });
  console.log("✓ Companies and company-scoped roles configured.");

  // 3. EVENT 1: APPLICATION SUBMITTED
  console.log("\n--- 3. Testing Job Application Trigger (APPLICATION_RECEIVED) ---");
  const jobARes = await apiRequest("/jobs", {
    method: "POST",
    headers: { Authorization: `Bearer ${empA.token}` },
    body: JSON.stringify({
      company_id: companyA.id,
      title: "Senior Full Stack Architect",
      description: "High-scale distributed systems development for Cambodia.",
      location: "Phnom Penh",
      employment_type: "FULL_TIME",
      experience_level: "SENIOR",
    }),
  });
  assert(jobARes.ok, "Job A created");
  const jobA = jobARes.data.data.job;

  // Publish Job A
  await apiRequest(`/jobs/${jobA.id}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${empA.token}` },
    body: JSON.stringify({ status: "PUBLISHED" }),
  });

  // Candidate A applies to Job A
  const applyRes = await apiRequest(`/applications/jobs/${jobA.id}/apply`, {
    method: "POST",
    headers: { Authorization: `Bearer ${candidateA.token}` },
    body: JSON.stringify({ cover_letter: "Excited to apply!" }),
  });
  assert(applyRes.ok, "Candidate A applied to Job A");
  const applicationA = applyRes.data.data.application;

  // Check Employer A notifications
  const empANotifs = await apiRequest("/notifications", {
    headers: { Authorization: `Bearer ${empA.token}` },
  });
  assert(empANotifs.ok, "Employer A fetched notifications");
  const empAAppNotif = empANotifs.data.data.notifications.find(
    (n) => n.type === "APPLICATION_RECEIVED" && n.metadata?.job_id === jobA.id
  );
  assert(empAAppNotif, "PASS: Employer A received APPLICATION_RECEIVED notification");
  console.log("✓ Employer A received:", empAAppNotif.title, "-", empAAppNotif.message);

  // Check Recruiter A notifications
  const recruiterNotifs = await apiRequest("/notifications", {
    headers: { Authorization: `Bearer ${recruiterA.token}` },
  });
  const recruiterAppNotif = recruiterNotifs.data.data.notifications.find(
    (n) => n.type === "APPLICATION_RECEIVED" && n.metadata?.job_id === jobA.id
  );
  assert(recruiterAppNotif, "PASS: Recruiter A received APPLICATION_RECEIVED notification");
  console.log("✓ Recruiter A received:", recruiterAppNotif.title);

  // Check Employer B (outsider) notifications -> MUST NOT receive anything
  const empBNotifs = await apiRequest("/notifications", {
    headers: { Authorization: `Bearer ${empB.token}` },
  });
  const leakedAppNotif = empBNotifs.data.data.notifications.find(
    (n) => n.metadata?.job_id === jobA.id
  );
  assert(!leakedAppNotif, "SECURITY PASS: Employer B received NO notification for Company A application!");

  // 4. EVENT 2: APPLICATION STATUS CHANGE
  console.log("\n--- 4. Testing Application Status Progression Trigger ---");
  await apiRequest(`/applications/${applicationA.id}/status`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${recruiterA.token}` },
    body: JSON.stringify({ status: "REVIEWING" }),
  });

  const candNotifsAfterReview = await apiRequest("/notifications", {
    headers: { Authorization: `Bearer ${candidateA.token}` },
  });
  const statusNotif = candNotifsAfterReview.data.data.notifications.find(
    (n) => n.type === "APPLICATION_STATUS_CHANGED" && n.metadata?.status === "REVIEWING"
  );
  assert(statusNotif, "PASS: Candidate A received APPLICATION_STATUS_CHANGED notification");
  console.log("✓ Candidate A received status update:", statusNotif.title, "-", statusNotif.message);

  // 5. EVENT 3: INTERVIEW TRIGGERS (SCHEDULE, RESCHEDULE, CANCEL)
  console.log("\n--- 5. Testing Interview Triggers (Scheduled, Rescheduled, Cancelled) ---");
  const schedDate = new Date(Date.now() + 86400000).toISOString();
  const scheduleRes = await apiRequest("/interviews", {
    method: "POST",
    headers: { Authorization: `Bearer ${recruiterA.token}` },
    body: JSON.stringify({
      application_id: applicationA.id,
      scheduled_at: schedDate,
      duration_minutes: 45,
      interview_type: "VIDEO",
      meeting_link: "https://meet.google.com/sakol-interview-room",
    }),
  });
  assert(scheduleRes.ok, "Interview scheduled");
  const interviewA = scheduleRes.data.data.interview;

  // Candidate receives INTERVIEW_SCHEDULED
  const candSchedNotifs = await apiRequest("/notifications", {
    headers: { Authorization: `Bearer ${candidateA.token}` },
  });
  const schedNotif = candSchedNotifs.data.data.notifications.find(
    (n) => n.type === "INTERVIEW_SCHEDULED" && n.metadata?.interview_id === interviewA.id
  );
  assert(schedNotif, "PASS: Candidate A received INTERVIEW_SCHEDULED notification");
  console.log("✓ Candidate A received:", schedNotif.title, "-", schedNotif.message);

  // Recruiter reschedules interview
  const reschedDate = new Date(Date.now() + 172800000).toISOString();
  await apiRequest(`/interviews/${interviewA.id}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${recruiterA.token}` },
    body: JSON.stringify({ scheduled_at: reschedDate }),
  });

  const candReschedNotifs = await apiRequest("/notifications", {
    headers: { Authorization: `Bearer ${candidateA.token}` },
  });
  const reschedNotif = candReschedNotifs.data.data.notifications.find(
    (n) => n.type === "INTERVIEW_RESCHEDULED" && n.metadata?.interview_id === interviewA.id
  );
  assert(reschedNotif, "PASS: Candidate A received INTERVIEW_RESCHEDULED notification");
  console.log("✓ Candidate A received:", reschedNotif.title);

  // Recruiter cancels interview
  await apiRequest(`/interviews/${interviewA.id}/cancel`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${recruiterA.token}` },
  });

  const candCancelNotifs = await apiRequest("/notifications", {
    headers: { Authorization: `Bearer ${candidateA.token}` },
  });
  const cancelNotif = candCancelNotifs.data.data.notifications.find(
    (n) => n.type === "INTERVIEW_CANCELLED" && n.metadata?.interview_id === interviewA.id
  );
  assert(cancelNotif, "PASS: Candidate A received INTERVIEW_CANCELLED notification");
  console.log("✓ Candidate A received:", cancelNotif.title);

  // 6. EVENT 4: CANDIDATE HIRING
  console.log("\n--- 6. Testing Hiring Trigger (CANDIDATE_HIRED) ---");
  const hireRes = await apiRequest(`/applications/${applicationA.id}/status`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${empA.token}` },
    body: JSON.stringify({ status: "HIRED" }),
  });
  assert(hireRes.ok, "Candidate A hired successfully");

  const candHiredNotifs = await apiRequest("/notifications", {
    headers: { Authorization: `Bearer ${candidateA.token}` },
  });
  const hiredNotif = candHiredNotifs.data.data.notifications.find(
    (n) => n.type === "CANDIDATE_HIRED" && n.metadata?.application_id === applicationA.id
  );
  assert(hiredNotif, "PASS: Candidate A received CANDIDATE_HIRED notification");
  assert(hiredNotif.link === "/job-seeker/applications", "Notification link points to the candidate's applications");
  console.log("✓ Candidate A received:", hiredNotif.title, "-", hiredNotif.message);

  // 7. UNREAD COUNT, MARK READ, AND MARK ALL READ
  console.log("\n--- 7. Testing Notification APIs (Unread Count, Mark Read, Mark All) ---");
  const initialUnread = await apiRequest("/notifications/unread-count", {
    headers: { Authorization: `Bearer ${candidateA.token}` },
  });
  assert(initialUnread.ok && initialUnread.data.data.unreadCount > 0, "Candidate A has unread notifications");
  const countBefore = initialUnread.data.data.unreadCount;
  console.log("✓ Initial Candidate unread count:", countBefore);

  // Mark single notification as read
  const markRes = await apiRequest(`/notifications/${hiredNotif.id}/read`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${candidateA.token}` },
  });
  assert(markRes.ok && markRes.data.data.notification.is_read === true, "Notification marked read");

  const unreadAfterSingle = await apiRequest("/notifications/unread-count", {
    headers: { Authorization: `Bearer ${candidateA.token}` },
  });
  assert(unreadAfterSingle.data.data.unreadCount === countBefore - 1, "Unread count decremented by 1");
  console.log("✓ Unread count after single read:", unreadAfterSingle.data.data.unreadCount);

  // Mark all read
  const markAllRes = await apiRequest("/notifications/read-all", {
    method: "PATCH",
    headers: { Authorization: `Bearer ${candidateA.token}` },
  });
  assert(markAllRes.ok, "Mark all read succeeded");

  const unreadAfterAll = await apiRequest("/notifications/unread-count", {
    headers: { Authorization: `Bearer ${candidateA.token}` },
  });
  assert(unreadAfterAll.data.data.unreadCount === 0, "PASS: All notifications marked as read (count: 0)");
  console.log("✓ Final unread count:", unreadAfterAll.data.data.unreadCount);

  // 8. SECURITY & USER ISOLATION
  console.log("\n--- 8. Direct API Security & User Isolation ---");
  // Candidate A attempts to mark Employer A's notification as read -> 404
  const crossMarkRes = await apiRequest(`/notifications/${empAAppNotif.id}/read`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${candidateA.token}` },
  });
  assert(crossMarkRes.status === 404, "SECURITY PASS: Cross-user notification manipulation blocked (404)");

  // Unauthenticated request -> 401
  const unauthRes = await apiRequest("/notifications");
  assert(unauthRes.status === 401, "SECURITY PASS: Unauthenticated access blocked (401)");

  // 9. IDEMPOTENCY & DUPLICATE PREVENTION
  console.log("\n--- 9. Testing Idempotency & Duplicate Prevention ---");
  // Repeating the same status update should not produce duplicate notification
  const preCount = (
    await apiRequest("/notifications", { headers: { Authorization: `Bearer ${candidateA.token}` } })
  ).data.data.notifications.length;

  await apiRequest(`/applications/${applicationA.id}/status`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${recruiterA.token}` },
    body: JSON.stringify({ status: "HIRED" }), // already HIRED
  });

  const postCount = (
    await apiRequest("/notifications", { headers: { Authorization: `Bearer ${candidateA.token}` } })
  ).data.data.notifications.length;

  assert(preCount === postCount, "PASS: Duplicate notification prevented on identical state transition");
  console.log("✓ Idempotency verified: Notification count unchanged on repeated state.");

  console.log("\n==================================================");
  console.log("ALL IN-APP NOTIFICATIONS E2E & SECURITY TESTS PASSED!");
  console.log("==================================================");
}

runNotificationTestSuite()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("\n❌ TEST SUITE ABORTED DUE TO ERROR:", err);
    process.exit(1);
  });
