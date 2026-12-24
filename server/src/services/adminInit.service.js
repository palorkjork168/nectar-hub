const { Category, ModerationReport, PlatformSetting } = require("../models");
const settingsService = require("./settings.service");

const DEFAULT_CATEGORIES = [
  { name: "Software Development", slug: "software-development", icon: "Code", description: "Frontend, Backend, Fullstack, Mobile, and DevOps engineering" },
  { name: "Design & Creative", slug: "design-creative", icon: "Palette", description: "UI/UX design, Brand identity, Motion graphics, and Illustration" },
  { name: "Marketing & Growth", slug: "marketing-growth", icon: "TrendingUp", description: "Performance marketing, SEO, Social media, and Content strategy" },
  { name: "Sales & Business Development", slug: "sales-bd", icon: "Briefcase", description: "Account management, B2B sales, Enterprise partnerships" },
  { name: "Finance & Accounting", slug: "finance-accounting", icon: "DollarSign", description: "Financial analysis, Tax, Auditing, and Corporate bookkeeping" },
  { name: "Customer Support & Success", slug: "customer-success", icon: "Headphones", description: "Help desk, Support operations, and Customer relationship retention" },
  { name: "Human Resources & Talent", slug: "hr-talent", icon: "Users", description: "Talent acquisition, People operations, Compensation & benefits" },
  { name: "Product & Project Management", slug: "product-management", icon: "Layers", description: "Product discovery, Agile delivery, Scrum, and Roadmap execution" },
];

async function ensureAdminTables() {
  try {
    await Category.sync();
    await ModerationReport.sync();
    await PlatformSetting.sync();

    // Seed default categories if empty
    const catCount = await Category.count();
    if (catCount === 0) {
      await Category.bulkCreate(DEFAULT_CATEGORIES);
    }

    await settingsService.ensureDefaults();
  } catch (error) {
    console.error("Admin init warning (non-fatal):", error.message);
  }
}

module.exports = {
  ensureAdminTables,
};

