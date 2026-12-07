const express = require("express");
const messageController = require("../controllers/message.controller");
const authenticate = require("../middleware/auth.middleware");

const router = express.Router();

// Root message endpoints (support ?application_id query and { application_id } body)
router.get("/", authenticate, (req, res, next) => {
  if (req.query.application_id || req.query.applicationId || req.query.appId) {
    return messageController.getApplicationMessages(req, res, next);
  }
  return messageController.getMyConversations(req, res, next);
});
router.post("/", authenticate, messageController.sendMessage);

// Application-linked messages
router.get("/applications/:applicationId/messages", authenticate, messageController.getApplicationMessages);
router.post("/applications/:applicationId/messages", authenticate, messageController.sendMessage);

// Overview of conversations
router.get("/conversations", authenticate, messageController.getMyConversations);

module.exports = router;

