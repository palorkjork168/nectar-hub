const authService = require("../services/auth.service");
const auditService = require("../services/audit.service");

const register = async (req, res) => {
  try {
    const user = await authService.register(req.body);

    auditService.recordAuditEvent({
      req,
      actorUserId: user.id,
      action: "USER_REGISTERED",
      entityType: "USER",
      entityId: user.id,
      description: `User ${user.email} registered an account`,
      metadata: { email: user.email },
    });

    res.status(201).json({
      success: true,
      message: "User registered successfully!",
      data: {
        user: {
          id: user.id,
          first_name: user.first_name,
          last_name: user.last_name,
          email: user.email,
          phone: user.phone,
          status: user.status,
        },
      },
    });
  } catch (error) {
    res.status(error.statusCode || 400).json({
      success: false,
      message: error.message,
    });
  }
};

const login = async (req, res) => {
  try {
    const result = await authService.login(req.body);

    auditService.recordAuditEvent({
      req,
      actorUserId: result.user.id,
      action: "LOGIN_SUCCESS",
      entityType: "AUTH",
      entityId: result.user.id,
      description: `User ${result.user.email} logged in successfully`,
      metadata: { email: result.user.email },
    });

    res.status(200).json({
      success: true,
      message: "Login successful!",
      data: {
        token: result.token,
        user: {
          id: result.user.id,
          first_name: result.user.first_name,
          last_name: result.user.last_name,
          email: result.user.email,
          phone: result.user.phone,
          status: result.user.status,
          roles: result.user.Roles ? result.user.Roles.map((r) => r.name) : [],
        },
      },
    });
  } catch (error) {
    auditService.recordAuditEvent({
      req,
      action: "LOGIN_FAILED",
      entityType: "AUTH",
      description: `Failed login attempt for email ${req.body.email || "unknown"}`,
      metadata: { email: req.body.email, reason: error.message },
    });

    res.status(401).json({
      success: false,
      message: error.message,
    });
  }
};

const getMe = async (req, res) => {
  try {
    const user = req.user;
    const authorizationService = require("../services/authorization.service");
    const { CompanyUserRole, Company, Role } = require("../models");

    const permissions = await authorizationService.getUserGlobalPermissions(user);

    // Fetch company roles
    const assignedRoles = await CompanyUserRole.findAll({
      where: { user_id: user.id },
      include: [
        { model: Company, as: "company", attributes: ["id", "name"] },
        { model: Role, as: "role", attributes: ["id", "name"] },
      ],
    });

    const companyRoles = assignedRoles.map((ar) => ({
      id: ar.id,
      company_id: ar.company_id,
      company_name: ar.company ? ar.company.name : null,
      role: ar.role ? ar.role.name : null,
    }));

    // Also include owned companies as EMPLOYER / OWNER
    const ownedCompanies = await Company.findAll({
      where: { owner_id: user.id },
      attributes: ["id", "name"],
    });

    ownedCompanies.forEach((comp) => {
      if (!companyRoles.some((cr) => cr.company_id === comp.id && cr.role === "EMPLOYER")) {
        companyRoles.push({
          id: `owner-${comp.id}`,
          company_id: comp.id,
          company_name: comp.name,
          role: "EMPLOYER",
          is_owner: true,
        });
      }
    });



    res.status(200).json({
      success: true,
      message: "Current user retrieved successfully!",
      data: {
        user: {
          id: user.id,
          first_name: user.first_name,
          last_name: user.last_name,
          email: user.email,
          phone: user.phone,
          avatar_url: user.avatar_url || user.UserProfile?.avatar_url || null,
          status: user.status,
          roles: user.Roles ? user.Roles.map((r) => r.name) : [],
          permissions,
          companyRoles,
          created_at: user.created_at,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve current user: " + error.message,
    });
  }
};



const changePassword = async (req, res) => {
  try {
    await authService.changePassword(req.user.id, req.body);

    auditService.recordAuditEvent({
      req,
      actorUserId: req.user.id,
      action: "PASSWORD_CHANGED",
      entityType: "USER",
      entityId: req.user.id,
      description: `User ${req.user.email} changed their password`,
      metadata: { email: req.user.email },
    });

    res.status(200).json({
      success: true,
      message: "Password changed successfully!",
    });
  } catch (error) {
    res.status(error.statusCode || 400).json({
      success: false,
      message: error.message || "Failed to change password",
    });
  }
};

const forgotPassword = (req, res) => {
  // Reply before looking the account up, so the response never reveals whether it exists
  authService
    .requestPasswordReset(req.body.email)
    .catch((error) => console.error("Password reset request failed:", error.message));

  res.status(200).json({
    success: true,
    message: "If an account exists for that email, we have sent a link to reset the password.",
  });
};

const resetPassword = async (req, res, next) => {
  try {
    const userId = await authService.resetPassword(req.body);

    auditService.recordAuditEvent({
      req,
      actorUserId: userId,
      action: "PASSWORD_RESET",
      entityType: "USER",
      entityId: userId,
      description: "Password was reset using an emailed link",
    });

    res.status(200).json({ success: true, message: "Password updated. Please sign in." });
  } catch (error) {
    next(error);
  }
};

/**
 * Logout controller:
 * Explicitly revokes active user tokens by incrementing token_version.
 * NOTE: As per system architecture, this currently invalidates all active sessions for this account across devices.
 */
const logout = async (req, res) => {
  try {
    if (req.user) {
      await req.user.increment("token_version");

      auditService.recordAuditEvent({
        req,
        actorUserId: req.user.id,
        action: "LOGOUT",
        entityType: "AUTH",
        entityId: req.user.id,
        description: `User ${req.user.email} logged out (session revoked across devices)`,
      });
    }

    res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Logout failed: " + error.message,
    });
  }
};

module.exports = {
  register,
  login,
  getMe,
  changePassword,
  forgotPassword,
  resetPassword,
  logout,
};

