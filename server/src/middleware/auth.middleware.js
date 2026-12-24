const jwt = require("jsonwebtoken");
const { User, Role, UserProfile } = require("../models");

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    let token = null;

    if (authHeader) {
      const [type, headerToken] = authHeader.split(" ");
      if (type === "Bearer" && headerToken) {
        token = headerToken;
      } else {
        return res.status(401).json({
          success: false,
          message: "Invalid authentication token format",
        });
      }
    }

    // Check if token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is required",
      });
    }

    // Verify JWT
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // Find the user
    const user = await User.findByPk(decoded.userId, {
      include: [
        {
          model: Role,
          through: {
            attributes: [],
          },
          attributes: ["id", "name"],
        },
        {
          model: UserProfile,
          required: false,
          attributes: ["avatar_url"],
        },
      ],
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User no longer exists",
      });
    }

    // Token Version / Revocation Check (Backward-compatible with legacy tokens)
    const tokenVersion = decoded.token_version !== undefined ? decoded.token_version : 0;
    if (tokenVersion !== user.token_version) {
      return res.status(401).json({
        success: false,
        message: "Session has expired or was revoked. Please log in again.",
      });
    }

    if (user.status !== "ACTIVE") {
      return res.status(403).json({
        success: false,
        message: "Your account is not active",
      });
    }

    // Attach user to request
    req.user = user;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token",
    });
  }
};

// For public routes: identifies the caller when a valid token is sent, and treats everyone else as a guest.
const optionalAuthenticate = (req, res, next) => {
  if (!req.headers.authorization) return next();
  const asGuest = { status: () => ({ json: () => next() }) };
  return authenticate(req, asGuest, next);
};

module.exports = authenticate;
module.exports.optional = optionalAuthenticate;
