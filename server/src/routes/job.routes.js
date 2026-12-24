const express = require("express");

const jobController = require("../controllers/job.controller");
const authenticate = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const authorize = require("../middleware/authorize.middleware");
const {
  createJobSchema,
  updateJobSchema,
} = require("../validators/job.validator");

const router = express.Router();

/*
|--------------------------------------------------------------------------
| Public Routes
|--------------------------------------------------------------------------
*/

router.get("/", jobController.getJobs);

router.get("/filters", jobController.getJobFilters);

router.get(
  "/my",
  authenticate,
  authorize("EMPLOYER", "ADMIN", "RECRUITER"),
  jobController.getMyJobs
);

router.get("/:id", authenticate.optional, jobController.getJobById);

/*
|--------------------------------------------------------------------------
| Protected Routes
|--------------------------------------------------------------------------
*/

router.post(
  "/",
  authenticate,
  authorize("EMPLOYER", "ADMIN", "RECRUITER"),
  validate(createJobSchema),
  jobController.createJob
);

router.put(
  "/:id",
  authenticate,
  authorize("EMPLOYER", "ADMIN", "RECRUITER"),
  validate(updateJobSchema),
  jobController.updateJob
);

router.patch(
  "/:id/status",
  authenticate,
  authorize("EMPLOYER", "ADMIN", "RECRUITER"),
  jobController.updateJobStatus
);

router.delete(
  "/:id",
  authenticate,
  authorize("EMPLOYER", "ADMIN", "RECRUITER"),
  jobController.deleteJob
);

module.exports = router;
