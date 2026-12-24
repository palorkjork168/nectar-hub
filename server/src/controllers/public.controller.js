const { Category } = require("../models");
const emailService = require("../services/email.service");
const settingsService = require("../services/settings.service");

const getPublicSettings = async (req, res, next) => {
  try {
    const { supportEmail, registrationOpen } = await settingsService.getSettings();
    res.json({ success: true, data: { support_email: supportEmail, registration_open: registrationOpen } });
  } catch (error) {
    next(error);
  }
};

const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.findAll({
      where: { is_active: true },
      attributes: ["id", "name", "slug"],
      order: [["name", "ASC"]],
    });
    res.json({ success: true, data: { categories } });
  } catch (error) {
    next(error);
  }
};

const sendContactMessage = async (req, res, next) => {
  try {
    const { supportEmail } = await settingsService.getSettings();
    const result = await emailService.sendTemplateEmail("contactMessage", supportEmail, req.body, {
      replyTo: req.body.email,
    });

    if (!result.success) {
      return res.status(502).json({
        success: false,
        message: `We could not send your message. Please email ${supportEmail} instead.`,
      });
    }
    res.json({ success: true, message: "Message sent" });
  } catch (error) {
    next(error);
  }
};

module.exports = { getPublicSettings, getCategories, sendContactMessage };
