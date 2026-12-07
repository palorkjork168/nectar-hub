const { verifyAndConsumeDownloadTicket } = require("../utils/downloadTicket");
const { User, Role } = require("../models");
const authenticate = require("./auth.middleware");

/**
 * Middleware that allows accessing a document endpoint via EITHER:
 * 1. A short-lived, single-use, resource-bound download ticket (?ticket=...), OR
 * 2. Standard Authorization: Bearer <session_jwt> header.
 *
 * Query-parameter session JWTs (?token=...) are strictly rejected.
 *
 * @param {string} resourceType - "application_cv" | "profile_resume"
 * @param {Function} [getResourceId] - Function to resolve the target resource ID from req
 */
const requireDownloadTicketOrAuth = (
  resourceType,
  getResourceId = (req) => req.params?.id || req.user?.id
) => {
  return async (req, res, next) => {
    // 1. Check for single-use download ticket in query parameter
    if (req.query?.ticket) {
      const targetResourceId = getResourceId(req);
      const result = verifyAndConsumeDownloadTicket({
        ticket: req.query.ticket,
        expectedResourceType: resourceType,
        expectedResourceId: targetResourceId,
      });

      if (!result.valid) {
        return res.status(result.statusCode || 401).json({
          success: false,
          message: result.error || "Invalid download ticket",
        });
      }

      const user = await User.findByPk(result.userId, {
        include: [
          {
            model: Role,
            through: { attributes: [] },
            attributes: ["id", "name"],
          },
        ],
      });

      if (!user || user.status !== "ACTIVE") {
        return res.status(401).json({
          success: false,
          message: "User account associated with this ticket is no longer active",
        });
      }

      req.user = user;
      req.authenticatedViaTicket = true;
      return next();
    }

    // 2. Fall back to standard Authorization: Bearer <token>
    return authenticate(req, res, next);
  };
};

module.exports = { requireDownloadTicketOrAuth };

