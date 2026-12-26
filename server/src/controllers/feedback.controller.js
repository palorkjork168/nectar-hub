const auditService = require("../services/audit.service");
const feedbackService = require("../services/feedback.service");

const STATUSES = ["PENDING", "APPROVED", "DECLINED"];

const handle = (action) => async (req, res, next) => {
  try {
    res.json({ success: true, ...(await action(req)) });
  } catch (error) {
    next(error);
  }
};

const getApproved = handle(async () => ({ data: { feedback: await feedbackService.getApproved() } }));

const getMine = handle(async (req) => ({ data: { feedback: await feedbackService.getMine(req.user.id) } }));

const save = handle(async (req) => ({
  message: "Feedback sent",
  data: { feedback: await feedbackService.save(req.user, req.body) },
}));

const remove = handle(async (req) => {
  await feedbackService.remove(req.user.id);
  return { message: "Feedback deleted" };
});

const getForReview = handle(async (req) => ({
  data: await feedbackService.getForReview(STATUSES.includes(req.query.status) ? req.query.status : null),
}));

const review = handle(async (req) => {
  const { status } = req.body;
  await feedbackService.review(req.params.id, req.user.id, req.body);
  auditService.recordAuditEvent({
    companyId: null,
    actorUserId: req.user.id,
    action: "FEEDBACK_REVIEWED",
    entityType: "Feedback",
    entityId: req.params.id,
    description: `Feedback #${req.params.id.substring(0, 8)} was ${status.toLowerCase()}`,
    metadata: { status },
    req,
  });
  return { message: "Feedback updated" };
});

module.exports = { getApproved, getMine, save, remove, getForReview, review };
