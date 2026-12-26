const { z } = require("zod");

const feedbackSchema = z.object({
  headline: z.string().trim().min(2, "Tell us your role, for example Accountant").max(80),
  message: z.string().trim().min(20, "Please write at least 20 characters").max(400, "Please keep it under 400 characters"),
});

const feedbackReviewSchema = z.object({
  status: z.enum(["APPROVED", "DECLINED"]),
  // The version the admin read, so an edit made in the meantime is never approved unseen
  updated_at: z.coerce.date(),
});

module.exports = { feedbackSchema, feedbackReviewSchema };
