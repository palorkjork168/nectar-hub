const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// In-memory set of consumed ticket IDs to enforce single-use property
const consumedTickets = new Set();

/**
 * Generate a short-lived (60s), single-use download ticket cryptographically bound
 * to a specific resource (e.g. application CV or candidate profile resume).
 *
 * @param {Object} options
 * @param {string} options.userId - ID of the authenticated user requesting the ticket
 * @param {string} options.resourceType - "application_cv" | "profile_resume"
 * @param {string} options.resourceId - ID of the target resource (applicationId or userId)
 * @param {number} [options.expiresInSeconds=60] - Expiration window (default: 60s)
 * @returns {string} Signed download ticket
 */
function generateDownloadTicket({
  userId,
  resourceType,
  resourceId,
  expiresInSeconds = 60,
}) {
  const jti = crypto.randomUUID();
  const payload = {
    sub: userId,
    type: "download_ticket",
    resourceType,
    resourceId: String(resourceId),
    jti,
  };

  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: expiresInSeconds,
  });
}

/**
 * Verify and consume a download ticket. Enforces single-use by marking jti as consumed.
 *
 * @param {Object} options
 * @param {string} options.ticket - The download ticket to verify
 * @param {string} options.expectedResourceType - Expected resourceType
 * @param {string} options.expectedResourceId - Expected resourceId
 * @returns {{ valid: boolean, userId?: string, error?: string, statusCode?: number }}
 */
function verifyAndConsumeDownloadTicket({
  ticket,
  expectedResourceType,
  expectedResourceId,
}) {
  if (!ticket) {
    return { valid: false, error: "Download ticket is required", statusCode: 401 };
  }

  try {
    const decoded = jwt.verify(ticket, process.env.JWT_SECRET);

    if (decoded.type !== "download_ticket") {
      return { valid: false, error: "Invalid ticket type", statusCode: 403 };
    }

    if (decoded.resourceType !== expectedResourceType) {
      return { valid: false, error: "Ticket resource type mismatch", statusCode: 403 };
    }

    if (expectedResourceId && String(decoded.resourceId) !== String(expectedResourceId)) {
      return { valid: false, error: "Ticket resource ID mismatch", statusCode: 403 };
    }

    if (consumedTickets.has(decoded.jti)) {
      return {
        valid: false,
        error: "Download ticket has already been used. Please request a new ticket.",
        statusCode: 403,
      };
    }

    // Mark as consumed (single-use)
    consumedTickets.add(decoded.jti);
    // Auto-prune from memory after 2 minutes to prevent unbounded growth
    setTimeout(() => {
      consumedTickets.delete(decoded.jti);
    }, 120000);

    return { valid: true, userId: decoded.sub };
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return {
        valid: false,
        error: "Download ticket has expired. Please request a new ticket.",
        statusCode: 401,
      };
    }
    return {
      valid: false,
      error: "Invalid or forged download ticket",
      statusCode: 401,
    };
  }
}

module.exports = {
  generateDownloadTicket,
  verifyAndConsumeDownloadTicket,
};

