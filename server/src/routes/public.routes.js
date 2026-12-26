const express = require("express");
const publicController = require("../controllers/public.controller");
const feedbackController = require("../controllers/feedback.controller");
const authenticate = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const { emailLimiter } = require("../middleware/rateLimit.middleware");
const { contactSchema } = require("../validators/contact.validator");
const { feedbackSchema } = require("../validators/feedback.validator");

const router = express.Router();

router.get("/settings/public", publicController.getPublicSettings);
router.get("/categories", publicController.getCategories);
router.post("/contact", emailLimiter, validate(contactSchema), publicController.sendContactMessage);

// Members write their own feedback; the public only sees what an admin approved
router.get("/feedback", feedbackController.getApproved);
router.get("/feedback/mine", authenticate, feedbackController.getMine);
router.put("/feedback/mine", authenticate, validate(feedbackSchema), feedbackController.save);
router.delete("/feedback/mine", authenticate, feedbackController.remove);

module.exports = router;
