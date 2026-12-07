const { z } = require("zod");

const createCompanySchema = z.object({
  name: z
    .string()
    .min(2, "Company name must be at least 2 characters")
    .max(150, "Company name must not exceed 150 characters"),

  business_registration_number: z
    .string()
    .min(2, "Business registration number must be at least 2 characters")
    .max(100)
    .optional(),

  industry: z
    .string()
    .min(2, "Industry is required")
    .max(100),

  email: z
    .string()
    .email("Please provide a valid company email")
    .optional(),

  phone: z
    .string()
    .min(3, "Contact phone is required")
    .max(30)
    .optional(),

  description: z
    .string()
    .min(5, "Company description must be at least 5 characters")
    .max(5000)
    .optional(),

  contact_person_name: z
    .string()
    .min(2, "Contact person name must be at least 2 characters")
    .max(150)
    .optional(),

  contact_person_position: z
    .string()
    .min(2, "Contact person position must be at least 2 characters")
    .max(100)
    .optional(),

  website: z
    .string()
    .url("Please provide a valid website URL")
    .optional()
    .or(z.literal("")),

  logo_url: z
    .string()
    .optional()
    .or(z.literal("")),

  business_registration_doc_url: z
    .string()
    .optional()
    .or(z.literal("")),

  address: z.string().max(255).optional().or(z.literal("")),
  city: z.string().max(100).optional().or(z.literal("")),
  country: z.string().max(100).optional().or(z.literal("")),

  company_size: z
    .enum([
      "1-10",
      "11-50",
      "51-200",
      "201-500",
      "500+",
    ])
    .optional(),
});

const updateCompanySchema = createCompanySchema.partial();

module.exports = {
  createCompanySchema,
  updateCompanySchema,
};
