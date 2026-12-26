const express = require("express");
const router = express.Router();
const adminController = require("../controllers/admin.controller");
const authenticate = require("../middleware/auth.middleware");
const authorize = require("../middleware/authorize.middleware");
const validate = require("../middleware/validate.middleware");
const feedbackController = require("../controllers/feedback.controller");
const { feedbackReviewSchema } = require("../validators/feedback.validator");

// Protect all admin routes — Super Admin role strictly enforced
router.use(authenticate);
router.use(authorize("ADMIN"));

// Phase 2: Dashboard Overview (Aggregated recruitment stats & health)
router.get("/dashboard", adminController.getDashboardStats);

// Phase 3: Company Management
router.get("/companies", adminController.getAllCompanies);
router.get("/companies/:id", adminController.getCompanyById);
router.put("/companies/:id/status", adminController.updateCompanyStatus);
router.put("/companies/:id", adminController.updateCompanyDetails);

// Phase 4: User Management (Job Seekers & Company Admins)
router.get("/users", adminController.getUsers);
router.put("/users/:id/status", adminController.updateUserStatus);
router.post("/users/:id/reset-password", adminController.resetUserPassword);

// Phase 5: Job Listing Moderation
router.get("/jobs", adminController.getAllJobs);
router.put("/jobs/:id/status", adminController.updateJobModeration);

// Phase 6: Categories and Taxonomy
router.get("/categories", adminController.getCategories);
router.post("/categories", adminController.createCategory);
router.put("/categories/:id", adminController.updateCategory);

// Phase 7: Reports and Moderation Center
router.get("/reports", adminController.getReports);
router.patch("/reports/:id", adminController.updateReport);

// Homepage feedback approval
router.get("/feedback", feedbackController.getForReview);
router.patch("/feedback/:id", validate(feedbackReviewSchema), feedbackController.review);

// Phase 8: Platform Audit Logs
router.get("/audit-logs", adminController.getAllAuditLogs);

// Phase 9: Platform Settings
router.get("/settings", adminController.getPlatformSettings);
router.put("/settings", adminController.updatePlatformSettings);

module.exports = router;
