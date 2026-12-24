const express = require("express");
const analyticsController = require("../controllers/analytics.controller");
const authenticate = require("../middleware/auth.middleware");
const {
  requirePermission,
  requireCompanyPermission,
} = require("../middleware/permission.middleware");

const router = express.Router();

router.use(authenticate);

// 1. Admin Platform-wide Analytics Overview
router.get(
  "/admin/overview",
  requirePermission("analytics.platform.view"),
  analyticsController.getAdminOverview
);

// 2. Employer / HR Company-scoped Analytics Overview
router.get(
  "/company/:companyId/overview",
  requireCompanyPermission("analytics.company.view"),
  analyticsController.getCompanyAnalytics
);

// 3. Export Recruitment Report (Aggregated CSV)
router.get(
  "/company/:companyId/recruitment/export",
  requireCompanyPermission("analytics.company.view"),
  analyticsController.exportCompanyRecruitment
);

module.exports = router;
