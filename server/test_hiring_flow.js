// Hiring is a recruitment status: it notifies the candidate and changes nothing else.
require("dotenv").config();
const bcrypt = require("bcryptjs");
const { User, Role, UserRole, Company, CompanyUserRole, Job, Application } = require("./src/models");

const BASE_URL = `http://127.0.0.1:${process.env.PORT || 5001}/api`;

function assert(condition, message) {
  if (!condition) throw new Error(message);
  console.log(`PASS: ${message}`);
}

async function api(path, { method = "GET", token, body } = {}) {
  const res = await fetch(BASE_URL + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

(async () => {
  const stamp = Date.now();
  const password_hash = await bcrypt.hash("Password123!", 10);
  const role = async (name) => (await Role.findOne({ where: { name } })).id;

  async function actor(name, roleName) {
    const email = `hiring_${name}_${stamp}@test.com`;
    const user = await User.create({ first_name: name, last_name: "Tester", email, password_hash });
    await UserRole.create({ user_id: user.id, role_id: await role(roleName) });
    const login = await api("/auth/login", { method: "POST", body: { email, password: "Password123!" } });
    return { id: user.id, token: login.data.data.token };
  }

  const owner = await actor("owner", "EMPLOYER");
  const outsider = await actor("outsider", "EMPLOYER");
  const recruiter = await actor("recruiter", "JOB_SEEKER");
  const candidate = await actor("candidate", "JOB_SEEKER");

  const company = await Company.create({ owner_id: owner.id, name: `Hiring Co ${stamp}`, status: "ACTIVE" });
  await Company.create({ owner_id: outsider.id, name: `Other Co ${stamp}`, status: "ACTIVE" });
  await CompanyUserRole.create({ user_id: recruiter.id, company_id: company.id, role_id: await role("RECRUITER"), created_by: owner.id });
  const job = await Job.create({
    company_id: company.id, title: "Systems Architect", description: "Backend systems architecture.",
    employment_type: "FULL_TIME", location: "Phnom Penh", status: "PUBLISHED",
  });

  const applied = await api(`/applications/${job.id}/apply`, { method: "POST", token: candidate.token, body: {} });
  assert(applied.status === 201, "candidate applies");
  const id = applied.data.data.application.id;
  const setStatus = (token, status) => api(`/applications/${id}/status`, { method: "PATCH", token, body: { status } });

  assert((await setStatus(outsider.token, "HIRED")).status === 403, "another company cannot hire the candidate");
  assert((await setStatus(candidate.token, "HIRED")).status === 403, "candidate cannot hire themselves");
  assert((await Application.findByPk(id)).status === "PENDING", "blocked attempts leave the application unchanged");

  assert((await setStatus(recruiter.token, "OFFERED")).status === 200, "company recruiter can make an offer");
  assert((await setStatus(owner.token, "HIRED")).status === 200, "owner marks the candidate as hired");
  assert((await setStatus(owner.token, "HIRED")).status === 200, "repeating the hire is harmless");

  const saved = await Application.findByPk(id);
  assert(saved.status === "HIRED", "application is HIRED");
  assert(saved.timeline.filter((entry) => entry.stage === "HIRED").length === 1, "timeline records the hire once");

  const me = await api("/auth/me", { token: candidate.token });
  assert(JSON.stringify(me.data.data.user.roles) === JSON.stringify(["JOB_SEEKER"]), "hired candidate remains only a job seeker");

  const inbox = await api("/notifications", { token: candidate.token });
  const hired = inbox.data.data.notifications.filter((n) => n.type === "CANDIDATE_HIRED");
  assert(hired.length === 1 && hired[0].link === "/job-seeker/applications", "candidate gets one hired notification linking to their applications");

  const overview = await api(`/analytics/company/${company.id}/overview`, { token: owner.token });
  assert(overview.data.data.funnel.hired === 1, "company analytics count the hire");

  for (const path of ["/attendance/me", "/leave/my", "/shifts", "/employees", "/departments", "/roster", "/locations", `/companies/${company.id}/team`]) {
    assert((await api(path, { token: owner.token })).status === 404, `removed endpoint ${path} returns 404`);
  }

  console.log("ALL HIRING TESTS PASSED");
  process.exit(0);
})().catch((error) => {
  console.error("HIRING TEST FAILED:", error.message);
  process.exit(1);
});
