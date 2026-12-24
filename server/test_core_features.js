// Password reset, contact form, job filters, job expiry and admin settings.
// Needs a backend started with EMAIL_PROVIDER=mock from this same folder.
require("dotenv").config();
const assert = require("assert");
const sequelize = require("./src/config/database");
const { Application, Category, Company, Job, Role, User } = require("./src/models");
const MockProvider = require("./src/services/email/providers/MockProvider");

const BASE_URL = `http://127.0.0.1:${process.env.PORT || 5001}/api`;
const stamp = Date.now();
const DAY = 24 * 60 * 60 * 1000;
const mailbox = new MockProvider();

const api = async (path, { token, method = "GET", body } = {}) => {
  const res = await fetch(BASE_URL + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json()) };
};
const post = (path, body, token) => api(path, { method: "POST", body, token });
const login = (email, password) => post("/auth/login", { email, password });

const register = async (name, password = "Password123!") => {
  const email = `core_${name}_${stamp}@test.com`.toLowerCase();
  const res = await post("/auth/register", { first_name: "Core", last_name: "Tester", email, password });
  assert.strictEqual(res.status, 201, res.message);
  return { email, token: (await login(email, password)).data.token, user: await User.findOne({ where: { email } }) };
};

const waitForEmail = async (match) => {
  for (let i = 0; i < 40; i++) {
    const found = mailbox.getSentEmails().filter(match).pop();
    if (found) return found;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("Expected email was not sent");
};
const resetToken = (email) => email.text.match(/reset-password#token=(\S+)/)[1];

let adminToken;
const saveSettings = (settings) =>
  api("/admin/settings", {
    method: "PUT",
    token: adminToken,
    body: { settings: Object.entries(settings).map(([key, value]) => ({ key, value })) },
  });

const testPasswordReset = async () => {
  const { email, token: session, user } = await register("Reset");
  const isReset = (m) => m.to === email && m.subject.includes("Reset");

  const unknown = await post("/auth/forgot-password", { email: `nobody_${stamp}@test.com` });
  const known = await post("/auth/forgot-password", { email: email.toUpperCase() });
  assert.strictEqual(known.status, 200);
  assert.deepStrictEqual(known, unknown, "the reply does not reveal which accounts exist");

  const token = resetToken(await waitForEmail(isReset));
  assert(!mailbox.getSentEmails().some((m) => m.to.startsWith(`nobody_${stamp}`)));
  assert.strictEqual((await api("/auth/me", { token })).status, 401, "a reset link is not a session");
  assert.strictEqual((await post("/auth/reset-password", { token: session, password: "Hacked123!" })).status, 400, "a session is not a reset link");
  assert.strictEqual((await post("/auth/reset-password", { token, password: "123" })).status, 400);

  const attempts = await Promise.all(["First123!", "Second123!"].map((password) => post("/auth/reset-password", { token, password })));
  assert.deepStrictEqual(attempts.map((r) => r.status).sort(), [200, 400], "a link works exactly once");
  const chosen = attempts[0].status === 200 ? "First123!" : "Second123!";
  assert.strictEqual((await login(email, "Password123!")).status, 401);
  assert.strictEqual((await login(email.toUpperCase(), chosen)).status, 200);
  assert.strictEqual((await api("/auth/me", { token: session })).status, 401, "old sessions end");

  const before = mailbox.getSentEmails().filter(isReset).length;
  const byAdmin = await post(`/admin/users/${user.id}/reset-password`, {}, adminToken);
  assert.strictEqual(byAdmin.status, 200, byAdmin.message);
  const sent = mailbox.getSentEmails().filter(isReset);
  assert.strictEqual(sent.length, before + 1, "the admin action sends an email");
  assert.strictEqual((await post("/auth/reset-password", { token: resetToken(sent.pop()), password: "Third123!" })).status, 200);

  mailbox.setSimulateFailure(true);
  try {
    assert.strictEqual((await post(`/admin/users/${user.id}/reset-password`, {}, adminToken)).status, 502, "a failed email is reported");
    assert.strictEqual((await post("/contact", { name: "Visitor", email, subject: "Help", message: "Please help me out." })).status, 502);
  } finally {
    mailbox.setSimulateFailure(false);
  }
  console.log("✓ Password reset");
};

const testContact = async () => {
  await saveSettings({ support_email: `support_${stamp}@test.com` });
  const message = { name: "Visitor", email: "visitor@test.com", subject: `Question ${stamp}`, message: "<b>Hello</b> there, I have a question." };
  assert.strictEqual((await post("/contact", message)).status, 200);
  const mail = await waitForEmail((m) => m.subject.includes(message.subject));
  assert.strictEqual(mail.to, `support_${stamp}@test.com`);
  assert.strictEqual(mail.replyTo, "visitor@test.com");
  assert(!mail.html.includes("<b>Hello</b>"), "visitor text is escaped");
  assert.strictEqual((await post("/contact", { ...message, email: "nope" })).status, 400);
  assert.strictEqual((await api("/settings/public")).data.support_email, `support_${stamp}@test.com`);
  console.log("✓ Contact form");
};

const testJobs = async () => {
  const { user: owner, token: ownerToken } = await register("Owner");
  const { user: seeker, token: seekerToken } = await register("Seeker");
  const industry = `Industry 100% ${stamp}`;
  const company = await Company.create({ owner_id: owner.id, name: `Core Company ${stamp}`, industry, status: "ACTIVE" });
  const category = await Category.create({ name: `Core ${stamp}`, slug: `core-${stamp}` });
  const make = (title, values = {}) =>
    Job.create({
      company_id: company.id, title, description: "A job used to check filters.", employment_type: "FULL_TIME",
      location: "Phnom Penh", status: "PUBLISHED", ...values,
    });
  await make("Low", { salary_min: 500, salary_max: 900, category_id: category.id });
  await make("High", { salary_min: 2000, salary_max: 3000 });
  await make("Hidden", { salary_min: 9000, salary_max: 9500, is_salary_visible: false });
  await make("Closes today", { application_deadline: new Date(new Date().toISOString().slice(0, 10)), salary_min: 1000, salary_max: 2200 });

  const titles = async (params) => {
    const res = await api(`/jobs?${new URLSearchParams({ company: company.name, limit: "50", ...params })}`);
    assert.strictEqual(res.status, 200, res.message);
    return res.data.jobs.map((j) => j.title);
  };
  const all = ["Closes today", "Hidden", "High", "Low"];
  assert.deepStrictEqual((await titles({})).sort(), all);
  assert.deepStrictEqual((await titles({ industry })).sort(), all);
  assert.deepStrictEqual(await titles({ industry: "Industry 100_" }), [], "wildcards are plain text");
  assert.deepStrictEqual(await titles({ category_id: category.id }), ["Low"]);
  assert.deepStrictEqual((await titles({ salary_min: "2100" })).sort(), ["Closes today", "Hidden", "High"]);
  assert.deepStrictEqual((await titles({ salary_max: "600" })).sort(), ["Hidden", "Low"]);
  assert.deepStrictEqual(await titles({ sort_by: "salary_max", sort_order: "desc" }), ["High", "Closes today", "Low", "Hidden"]);
  assert.strictEqual((await api("/jobs?category_id=nope")).status, 400);

  const filters = (await api("/jobs/filters")).data;
  assert.strictEqual(filters.companies.find((o) => o.value === company.name).count, 4);
  assert.strictEqual(filters.industries.find((o) => o.value === industry).count, 4);
  assert.strictEqual(filters.categories.find((o) => o.value === category.id).count, 1);
  assert((await api("/categories")).data.categories.some((c) => c.id === category.id));
  console.log("✓ Job filters");

  const late = await make("Past deadline", { application_deadline: new Date(Date.now() - 2 * DAY) });
  const stale = await make("Old job");
  await Job.update({ published_at: new Date(Date.now() - 61 * DAY) }, { where: { id: stale.id } });
  const extended = await make("Old with deadline", { application_deadline: new Date(Date.now() + DAY) });
  await Job.update({ published_at: new Date(Date.now() - 61 * DAY) }, { where: { id: extended.id } });
  assert.deepStrictEqual((await titles({})).sort(), [...all, "Old with deadline"], "expired jobs leave the list");
  assert.strictEqual((await api("/jobs/filters")).data.companies.find((o) => o.value === company.name).count, 5);

  for (const job of [late, stale]) {
    assert.strictEqual((await api(`/jobs/${job.id}`)).status, 404);
    assert.strictEqual((await post(`/applications/jobs/${job.id}/apply`, {}, seekerToken)).status, 400);
    assert.strictEqual((await post(`/jobs/${job.id}/save`, {}, seekerToken)).status, 404);
  }
  await Application.create({ job_id: late.id, user_id: seeker.id });
  assert.strictEqual((await api(`/jobs/${late.id}`, { token: seekerToken })).data.job.is_expired, true);

  const mine = (await api("/jobs/my", { token: ownerToken })).data.jobs;
  assert.deepStrictEqual(mine.filter((j) => j.is_expired).map((j) => j.title).sort(), ["Old job", "Past deadline"]);
  const setStatus = (id, status) => api(`/jobs/${id}/status`, { method: "PATCH", token: ownerToken, body: { status } });
  await setStatus(stale.id, "PAUSED");
  assert.strictEqual((await setStatus(stale.id, "PUBLISHED")).status, 200);
  assert.strictEqual((await api(`/jobs/${stale.id}`)).status, 200, "publishing again reopens the job");
  await setStatus(late.id, "PAUSED");
  assert.strictEqual((await setStatus(late.id, "PUBLISHED")).status, 400, "a past deadline blocks publishing");
  const cleared = await api(`/jobs/${late.id}`, { method: "PUT", token: ownerToken, body: { application_deadline: null, status: "PUBLISHED" } });
  assert.strictEqual(cleared.status, 200, cleared.message);
  assert.strictEqual((await api(`/jobs/${late.id}`)).status, 200, "the deadline can be removed");

  await Job.update({ published_at: new Date(Date.now() - 10 * DAY) }, { where: { id: stale.id } });
  await saveSettings({ job_auto_expire_days: "7" });
  assert.strictEqual((await api(`/jobs/${stale.id}`)).status, 404, "the expiry setting is applied");
  console.log("✓ Job expiry");
};

const testSettings = async () => {
  assert.strictEqual((await saveSettings({ job_auto_expire_days: "3" })).status, 400);
  assert.strictEqual((await saveSettings({ support_email: "nope" })).status, 400);
  assert.strictEqual((await saveSettings({ made_up: "1" })).status, 400);

  const company = { name: `Auto ${stamp}`, industry: "Technology", business_registration_number: "A-1" };
  await saveSettings({ company_approval_required: "false" });
  const auto = await register("Auto");
  assert.strictEqual((await post("/companies", company, auto.token)).data.company.status, "ACTIVE");
  const rejected = await register("Rejected");
  await Company.create({ owner_id: rejected.user.id, name: "Turned down", status: "REJECTED" });
  assert.strictEqual((await post("/companies", company, rejected.token)).data.company.status, "PENDING", "rejected owners are still reviewed");
  await saveSettings({ company_approval_required: "true" });
  const manual = await register("Manual");
  assert.strictEqual((await post("/companies", company, manual.token)).data.company.status, "PENDING");

  await saveSettings({ allow_public_registration: "false" });
  const closed = await post("/auth/register", { first_name: "Too", last_name: "Late", email: `late_${stamp}@test.com`, password: "Password123!" });
  assert.strictEqual(closed.status, 403);
  assert.strictEqual((await api("/settings/public")).data.registration_open, false);
  console.log("✓ Admin settings");
};

(async () => {
  const admin = await register("Admin");
  await admin.user.addRole(await Role.findOne({ where: { name: "ADMIN" } }));
  adminToken = admin.token;
  const original = Object.fromEntries((await api("/admin/settings", { token: adminToken })).data.map((s) => [s.key, s.value]));
  try {
    await testPasswordReset();
    await testContact();
    await testJobs();
    await testSettings();
  } finally {
    assert.strictEqual((await saveSettings(original)).status, 200, "original settings restored");
  }
  console.log("ALL CORE FEATURE TESTS PASSED");
})()
  .catch((error) => { console.error("❌ TEST FAILED:", error); process.exitCode = 1; })
  .finally(() => sequelize.close());
