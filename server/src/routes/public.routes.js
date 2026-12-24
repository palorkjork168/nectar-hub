const express = require("express");
const publicController = require("../controllers/public.controller");
const validate = require("../middleware/validate.middleware");
const { emailLimiter } = require("../middleware/rateLimit.middleware");
const { contactSchema } = require("../validators/contact.validator");

const router = express.Router();

router.get("/settings/public", publicController.getPublicSettings);
router.get("/categories", publicController.getCategories);
router.post("/contact", emailLimiter, validate(contactSchema), publicController.sendContactMessage);

module.exports = router;
