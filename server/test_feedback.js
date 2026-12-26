// Homepage feedback: only what a real member wrote and an admin approved may appear publicly.
require("dotenv").config();
const assert = require("assert");
const sequelize = require("./src/config/database");
const { Feedback, Role, User, UserRole } = require("./src/models");

const BASE_URL = `http://127.0.0.1:${process.env.PORT || 5001}/api`;
const stamp = Date.now();

const api = async (path, { token, method = "GET", body } = {}) => {
  const res = await fetch(BASE_URL + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json()) };
};

const register = async (name) => {
  const account = { email: `feedback_${name}_${stamp}@test.com`.toLowerCase(), password: "Password123!" };
  const res = await api("/auth/register", { method: "POST", body: { ...account, first_name: name, last_name: "Tester" } });
  assert.strictEqual(res.status, 201, res.message);
  const user = await User.findOne({ where: { email: account.email } });
  return { user, token: (await api("/auth/login", { method: "POST", body: account })).data.token };
};

(async () => {
  const member = await register("Member");
  const admin = await register("Admin");
  const [role] = await Role.findOrCreate({ where: { name: "ADMIN" } });
  await UserRole.findOrCreate({ where: { user_id: admin.user.id, role_id: role.id } });

  const write = (token, body) => api("/feedback/mine", { token, method: "PUT", body });
  const publicEntry = async () => (await api("/feedback")).data.feedback.find((item) => item.name === "Member Tester" && item.message.includes(stamp));
  const adminEntry = async () => (await api("/admin/feedback", { token: admin.token })).data.find((item) => item.user_id === member.user.id);
  const review = (token, entry, status) =>
    api(`/admin/feedback/${entry.id}`, { token, method: "PATCH", body: { status, updated_at: entry.updatedAt } });
  const text = { headline: "Accountant", message: `I could follow my application the whole way. ${stamp}` };

  try {
    assert.strictEqual((await write(undefined, text)).status, 401);
    assert.strictEqual((await write(member.token, { ...text, message: "Too short" })).status, 400);
    assert.strictEqual((await write(member.token, { ...text, message: "x".repeat(401) })).status, 400);
    assert.strictEqual((await write(admin.token, text)).status, 403);
    console.log("✓ Only signed-in members can write feedback, never admins");

    assert.strictEqual((await write(member.token, { ...text, status: "APPROVED" })).data.feedback.status, "PENDING");
    assert.strictEqual(await publicEntry(), undefined);
    console.log("✓ New feedback stays private until it is approved");

    const first = await adminEntry();
    assert.strictEqual((await api("/admin/feedback", { token: member.token })).status, 403);
    assert.strictEqual((await review(member.token, first, "APPROVED")).status, 403);
    assert.strictEqual((await review(admin.token, first, "APPROVED")).status, 200);
    assert.deepStrictEqual(Object.keys(await publicEntry()).sort(), ["headline", "id", "message", "name"]);
    console.log("✓ An admin approves it, and only the name, role and words are public");

    const stale = await adminEntry();
    await write(member.token, { ...text, message: `A different text after approval. ${stamp}` });
    assert.strictEqual(await publicEntry(), undefined);
    assert.strictEqual((await review(admin.token, stale, "APPROVED")).status, 409);
    assert.strictEqual(await Feedback.count({ where: { user_id: member.user.id } }), 1);
    console.log("✓ An edit needs a new approval and can't be approved unseen");

    await review(admin.token, await adminEntry(), "APPROVED");
    await member.user.update({ status: "SUSPENDED" });
    assert.strictEqual(await publicEntry(), undefined);
    await member.user.update({ status: "ACTIVE" });
    assert(await publicEntry());
    assert.strictEqual((await api("/feedback/mine", { token: member.token, method: "DELETE" })).status, 200);
    assert.strictEqual(await publicEntry(), undefined);
    assert.strictEqual((await api("/feedback/mine", { token: member.token })).data.feedback, null);
    console.log("✓ Suspended members are hidden, and members can delete their feedback");
  } finally {
    await Feedback.destroy({ where: { user_id: [member.user.id, admin.user.id] } });
    await sequelize.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
