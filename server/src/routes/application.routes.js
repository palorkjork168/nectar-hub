const express = require("express");

const applicationController = require(
  "../controllers/application.controller"
);

const authenticate = require(
  "../middleware/auth.middleware"
);

const authorize = require(
  "../middleware/authorize.middleware"
);

const validate = require(
  "../middleware/validate.middleware"
);

const {
  requireDownloadTicketOrAuth,
} = require("../middleware/ticketAuth.middleware");

const {
  createApplicationSchema,
  updateApplicationStatusSchema,
  hireApplicantSchema,
} = require("../validators/application.validator");

const router = express.Router();

// Apply for a job (supports both /:jobId/apply and /jobs/:jobId/apply)
router.post(
  "/:jobId/apply",
  authenticate,
  authorize("JOB_SEEKER"),
  validate(createApplicationSchema),
  applicationController.applyForJob
);

router.post(
  "/jobs/:jobId/apply",
  authenticate,
  authorize("JOB_SEEKER"),
  validate(createApplicationSchema),
  applicationController.applyForJob
);

// Generate short-lived, single-use download ticket for CV viewing
router.post(
  "/:id/cv-ticket",
  authenticate,
  applicationController.generateApplicationCVTicket
);

// Secure CV download proxy endpoint (supports single-use ticket or Bearer authentication)
router.get(
  "/:id/cv",
  requireDownloadTicketOrAuth("application_cv", (req) => req.params.id),
  applicationController.downloadApplicationCV
);

// Get my applications
router.get(
  "/my",
  authenticate,
  applicationController.getMyApplications
);

// Job seeker withdraws application
router.patch(
  "/:id/withdraw",
  authenticate,
  authorize("JOB_SEEKER", "ADMIN"),
  applicationController.withdrawApplication
);

// Employer or Admin views all applications across jobs
router.get(
  "/all",
  authenticate,
  authorize("EMPLOYER", "ADMIN", "RECRUITER", "HR"),
  applicationController.getAllApplications
);

// Employer views applicants for a job
router.get(
  "/job/:jobId",
  authenticate,
  authorize("EMPLOYER", "ADMIN", "RECRUITER"),
  applicationController.getJobApplications
);

// Employer updates application status
router.patch(
  "/:id/status",
  authenticate,
  authorize("EMPLOYER", "ADMIN", "RECRUITER"),
  validate(updateApplicationStatusSchema),
  applicationController.updateApplicationStatus
);

// Employer or Admin views single application detail
router.get(
  "/:id",
  authenticate,
  authorize("EMPLOYER", "ADMIN", "RECRUITER", "HR"),
  applicationController.getApplicantDetails
);

router.get(
  "/:id/applicant",
  authenticate,
  authorize("EMPLOYER", "ADMIN", "RECRUITER", "HR"),
  applicationController.getApplicantDetails
);

// Employer hires accepted applicant
router.post(
  "/:id/hire",
  authenticate,
  authorize("EMPLOYER", "ADMIN", "HR"),
  validate(hireApplicantSchema),
  applicationController.hireApplicant
);

module.exports = router;
