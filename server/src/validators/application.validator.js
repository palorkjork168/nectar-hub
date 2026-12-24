const { z } = require("zod");

const createApplicationSchema = z.object({
  cover_letter: z
    .string()
    .max(5000)
    .optional()
    .or(z.literal("")),

  cv_url: z
    .string()
    .url("Please provide a valid CV URL")
    .optional()
    .or(z.literal("")),

  custom_data: z.record(z.any()).optional(),
});

const updateApplicationStatusSchema = z.object({
  status: z.enum([
    "APPLIED",
    "PENDING",
    "REVIEWING",
    "SHORTLISTED",
    "INTERVIEW",
    "OFFERED",
    "HIRED",
    "ACCEPTED",
    "REJECTED",
    "WITHDRAWN",
  ]),
  rejection_reason: z.string().max(1000).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
});

module.exports = {
  createApplicationSchema,
  updateApplicationStatusSchema,
};
