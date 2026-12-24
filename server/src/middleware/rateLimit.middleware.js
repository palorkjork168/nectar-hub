const rateLimit = require("express-rate-limit");

const createLimiter = (max, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max,
    message: { success: false, message },
    standardHeaders: true,
    legacyHeaders: false,
  });

const authLimiter = createLimiter(
  100,
  "Too many authentication requests from this IP, please try again later."
);

// Stricter, because each request can send an email
const emailLimiter = createLimiter(10, "Too many requests. Please try again in 15 minutes.");

module.exports = { authLimiter, emailLimiter };
