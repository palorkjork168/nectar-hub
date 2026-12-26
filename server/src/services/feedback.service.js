const { Feedback, User } = require("../models");

const fail = (message, statusCode) => Object.assign(new Error(message), { statusCode });

/** Approved feedback for the homepage, newest approval first. */
const getApproved = async () => {
  const rows = await Feedback.findAll({
    where: { status: "APPROVED" },
    attributes: ["id", "headline", "message"],
    include: [{ model: User, as: "author", attributes: ["first_name", "last_name"], where: { status: "ACTIVE" } }],
    order: [["reviewed_at", "DESC"]],
    limit: 6,
  });
  return rows.map(({ id, headline, message, author }) => ({
    id,
    headline,
    message,
    name: `${author.first_name} ${author.last_name}`.trim(),
  }));
};

const getMine = (userId) =>
  Feedback.findOne({ where: { user_id: userId }, attributes: ["headline", "message", "status"] });

/** Each member has one entry. Changing it sends it back for approval. */
const save = async (user, { headline, message }) => {
  if (user.Roles.some((role) => role.name === "ADMIN")) {
    throw fail("Feedback comes from job seekers and hiring teams, not from admins.", 403);
  }
  const values = { headline, message, status: "PENDING", reviewed_by: null, reviewed_at: null };
  const [feedback, created] = await Feedback.findOrCreate({ where: { user_id: user.id }, defaults: values });
  if (!created) await feedback.update(values);
  return { headline, message, status: feedback.status };
};

const remove = (userId) => Feedback.destroy({ where: { user_id: userId } });

const getForReview = (status) =>
  Feedback.findAll({
    where: status ? { status } : {},
    include: [{ model: User, as: "author", attributes: ["first_name", "last_name", "email"] }],
    order: [["updated_at", "DESC"]],
    limit: 200,
  });

const review = async (id, adminId, { status, updated_at }) => {
  if (!(await Feedback.count({ where: { id } }))) throw fail("Feedback not found", 404);
  const [changed] = await Feedback.update(
    { status, reviewed_by: adminId, reviewed_at: new Date() },
    { where: { id, updated_at } }
  );
  if (!changed) throw fail("This feedback changed after you opened it. Read the new version first.", 409);
};

module.exports = { getApproved, getMine, save, remove, getForReview, review };
