const { z } = require("zod");
const sequelize = require("../config/database");
const { PlatformSetting } = require("../models");

const booleanText = z.enum(["true", "false"], "must be true or false");

// Every setting listed here changes how the platform behaves. Values are stored as text.
const SETTINGS = {
  company_approval_required: {
    value: "true",
    description: "Whether new company registrations require Super Admin review",
    schema: booleanText,
  },
  job_auto_expire_days: {
    value: "60",
    description: "Days a published job stays open when it has no application deadline",
    schema: z.string().regex(/^\d+$/, "must be a whole number").refine((v) => +v >= 7 && +v <= 365, "must be between 7 and 365"),
  },
  allow_public_registration: {
    value: "true",
    description: "Allow public job seekers and employers to register",
    schema: booleanText,
  },
  support_email: {
    value: "support@nectarhub.asia",
    description: "Receives contact form messages and is shown on public pages",
    schema: z.string().trim().email("must be a valid email address"),
  },
};

const CACHE_MS = 10 * 1000;
let cache = null;

const loadValues = async () => {
  if (cache && cache.expires > Date.now()) return cache.values;
  const rows = await PlatformSetting.findAll({ where: { key: Object.keys(SETTINGS) } });
  const saved = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  const values = Object.fromEntries(
    Object.entries(SETTINGS).map(([key, { value, schema }]) => {
      const parsed = schema.safeParse(saved[key]);
      return [key, parsed.success ? parsed.data : value];
    })
  );
  cache = { values, expires: Date.now() + CACHE_MS };
  return values;
};

const getSettings = async () => {
  const values = await loadValues();
  return {
    companyApprovalRequired: values.company_approval_required === "true",
    jobAutoExpireDays: Number(values.job_auto_expire_days),
    registrationOpen: values.allow_public_registration === "true",
    supportEmail: values.support_email,
  };
};

const listSettings = async () => {
  const values = await loadValues();
  return Object.entries(SETTINGS).map(([key, { description }]) => ({ key, value: values[key], description }));
};

const updateSettings = async (items, userId) => {
  const changes = items.map(({ key, value }) => {
    const parsed = Object.hasOwn(SETTINGS, key) && SETTINGS[key].schema.safeParse(String(value));
    if (!parsed || !parsed.success) {
      const reason = parsed ? parsed.error.issues[0].message : "is not a known setting";
      const error = new Error(`${key} ${reason}`);
      error.statusCode = 400;
      throw error;
    }
    return { key, value: parsed.data, description: SETTINGS[key].description, updated_by: userId };
  });

  await sequelize.transaction(async (transaction) => {
    for (const change of changes) await PlatformSetting.upsert(change, { transaction });
  });
  cache = null;
  return listSettings();
};

const ensureDefaults = async () => {
  for (const [key, { value, description }] of Object.entries(SETTINGS)) {
    await PlatformSetting.findOrCreate({ where: { key }, defaults: { value, description } });
  }
};

module.exports = { getSettings, listSettings, updateSettings, ensureDefaults };
