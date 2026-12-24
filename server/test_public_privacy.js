// Employer signup, and what guests, candidates and other companies can see of jobs and companies.
require("dotenv").config();
const assert = require("assert");
const sequelize = require("./src/config/database");
const { Company, Job } = require("./src/models");

const BASE_URL = `http://127.0.0.1:${process.env.PORT || 5001}/api`;
const stamp = Date.now();

const api = async (path, { token, method = "GET", body } = {}) => {
  const res = await fetch(BASE_URL + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

const signUp = async (name) => {
  const email = `privacy_${name}_${stamp}@test.com`;
  const password = "Password123!";
  const reg = await api("/auth/register", { method: "POST", body: { first_name: "Test", last_name: "Person", email, password } });
  assert.strictEqual(reg.status, 201);
  const login = await api("/auth/login", { method: "POST", body: { email, password } });
  return login.body.data.token;
};

const PRIVATE_FIELDS = [
  "owner_id", "email", "phone", "address", "business_registration_number", "business_registration_doc_url",
  "contact_person_name", "contact_person_position", "rejection_reason", "resubmitted_at",
];
const assertPublicCompany = (company, where) => {
  assert(company?.name, `${where}: company is present`);
  for (const field of PRIVATE_FIELDS) assert(!(field in company), `${where} exposes company ${field}`);
};

const registerCompany = async (name) => {
  const token = await signUp(name);
  const res = await api("/companies", {
    method: "POST",
    token,
    body: {
      name: `${name} ${stamp}`, industry: "Technology", business_registration_number: "SECRET-123",
      email: "private@test.com", phone: "012345678", contact_person_name: "Private Person",
    },
  });
  assert.strictEqual(res.status, 201, JSON.stringify(res.body));
  return { token, companyId: res.body.data.company.id };
};

(async () => {
  // Employer signup: a plain account becomes an employer by registering a company
  const { token: owner, companyId } = await registerCompany("Owner");
  const me = await api("/auth/me", { token: owner });
  assert(me.body.data.user.roles.includes("EMPLOYER"), "registering a company grants EMPLOYER");
  const { token: rival } = await registerCompany("Rival");
  const seeker = await signUp("seeker");
  const bystander = await signUp("bystander");
  console.log("✓ New accounts become employers by registering a company");

  await Company.update({ status: "ACTIVE" }, { where: { id: companyId } });
  const created = await api("/jobs", {
    method: "POST",
    token: owner,
    body: {
      company_id: companyId, title: "Hidden Salary Engineer", description: "A job used to check privacy rules.",
      employment_type: "FULL_TIME", location: "Phnom Penh", salary_min: 1000, salary_max: 2000,
      is_salary_visible: false, status: "DRAFT",
    },
  });
  assert.strictEqual(created.status, 201, JSON.stringify(created.body));
  const jobId = created.body.data.job.id;
  await api(`/jobs/${jobId}/skills`, { method: "POST", token: owner, body: { skill_name: "React" } });
  await api("/profile/skills", { method: "POST", token: seeker, body: { skill_name: "React", level: "ADVANCED" } });

  // Drafts
  for (const [who, token] of [["guest", undefined], ["seeker", seeker], ["rival", rival], ["bad token", "nonsense"]]) {
    assert.strictEqual((await api(`/jobs/${jobId}`, { token })).status, 404, `${who} cannot open a draft`);
    assert.strictEqual((await api(`/jobs/${jobId}/skills`, { token })).status, 404, `${who} cannot list draft skills`);
  }
  assert.strictEqual((await api(`/jobs/${jobId}/save`, { method: "POST", token: seeker })).status, 404, "drafts cannot be saved");
  const ownDraft = await api(`/jobs/${jobId}`, { token: owner });
  assert.strictEqual(ownDraft.status, 200);
  assert.strictEqual(Number(ownDraft.body.data.job.salary_min), 1000, "owner sees the hidden salary");
  console.log("✓ Drafts are visible only to the company that owns them");

  // Published
  await Job.update({ status: "PUBLISHED" }, { where: { id: jobId } });
  assert.strictEqual((await api(`/jobs/${jobId}/save`, { method: "POST", token: seeker })).status, 201);
  const applied = await api(`/applications/jobs/${jobId}/apply`, { method: "POST", token: seeker, body: { cover_letter: "Hello, I would like to apply." } });
  assert.strictEqual(applied.status, 201, JSON.stringify(applied.body));
  const applicationId = applied.body.data.application.id;

  const interview = await api("/interviews", {
    method: "POST",
    token: owner,
    body: {
      application_id: applicationId, scheduled_at: new Date(Date.now() + 86400000).toISOString(),
      interview_type: "PHONE", notes: "Bring your portfolio",
    },
  });
  assert.strictEqual(interview.status, 201, JSON.stringify(interview.body));
  const interviewId = interview.body.data.interview.id;

  const list = (await api("/jobs?search=Hidden%20Salary&limit=100")).body.data.jobs;
  const views = {
    "job page": (await api(`/jobs/${jobId}`)).body.data.job,
    "job list": list.find((j) => j.id === jobId),
    "saved jobs": (await api("/jobs/saved", { token: seeker })).body.data.savedJobs[0].job,
    "recommended jobs": (await api("/jobs/recommended", { token: seeker })).body.data.recommendations.find((r) => r.job.id === jobId).job,
    "my applications": (await api("/applications/my", { token: seeker })).body.data.applications[0].Job,
    "my interviews": (await api("/interviews/my", { token: seeker })).body.data.interviews[0].application.Job,
    "interview page": (await api(`/interviews/${interviewId}`, { token: seeker })).body.data.interview.application.Job,
  };
  for (const [where, job] of Object.entries(views)) {
    assertPublicCompany(job.Company, where);
    assert.strictEqual(job.salary_min, null, `${where} exposes a hidden salary`);
    assert.strictEqual(job.salary_max, null, `${where} exposes a hidden salary`);
  }
  console.log("✓ Company details and hidden salaries stay private in every candidate view");

  // Employer debrief notes
  const candidateNotes = async () => [
    (await api("/interviews/my", { token: seeker })).body.data.interviews[0].notes,
    (await api(`/interviews/${interviewId}`, { token: seeker })).body.data.interview.notes,
    (await api(`/interviews/application/${applicationId}`, { token: seeker })).body.data.interviews[0].notes,
  ];
  assert.deepStrictEqual(await candidateNotes(), Array(3).fill("Bring your portfolio"), "instructions reach the candidate");
  const done = await api(`/interviews/${interviewId}/complete`, { method: "PATCH", token: owner, body: { notes: "Weak answers" } });
  assert.strictEqual(done.status, 200, JSON.stringify(done.body));
  assert.deepStrictEqual(await candidateNotes(), [null, null, null], "debrief notes stay private");
  const ownerView = await api(`/interviews/${interviewId}`, { token: owner });
  assert(ownerView.body.data.interview.notes.includes("Weak answers"), "employer keeps the debrief");
  console.log("✓ Interview debrief notes stay with the employer");

  // Closed jobs and suspended companies
  await Job.update({ status: "CLOSED" }, { where: { id: jobId } });
  assert.strictEqual((await api(`/jobs/${jobId}`)).status, 404);
  assert.strictEqual((await api(`/jobs/${jobId}`, { token: seeker })).status, 200, "applicants can still open the job");
  await Job.update({ status: "PUBLISHED" }, { where: { id: jobId } });
  await Company.update({ status: "SUSPENDED" }, { where: { id: companyId } });
  assert.strictEqual((await api(`/jobs/${jobId}`)).status, 404);
  const late = await api(`/applications/jobs/${jobId}/apply`, { method: "POST", token: bystander, body: {} });
  assert.strictEqual(late.status, 400, "suspended companies receive no applications");
  console.log("✓ Closed jobs and suspended companies are hidden");
  console.log("ALL PRIVACY TESTS PASSED");
})()
  .catch((error) => { console.error("❌ TEST FAILED:", error); process.exitCode = 1; })
  .finally(() => sequelize.close());
