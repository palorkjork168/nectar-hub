const { CompanyUserRole, Company, Role } = require("../models");

const authorize = (...allowedRoles) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication token is required",
        });
      }

      const userRoles = (req.user.Roles || []).map((role) => role.name);

      // 1. Direct global role check (e.g. ADMIN, JOB_SEEKER, EMPLOYER)
      let hasRole = allowedRoles.some((role) => userRoles.includes(role));

      // 2. If not matched globally, check company-scoped role assignments
      if (!hasRole && req.user.id) {
        // Support both camelCase and snake_case across params, body, and query
        const targetCompanyId =
          req.params?.companyId ||
          req.params?.company_id ||
          req.body?.companyId ||
          req.body?.company_id ||
          req.query?.companyId ||
          req.query?.company_id;

        if (targetCompanyId) {
          // Strictly evaluate against the target company in the request context (Prevents cross-tenant BOLA)
          // A. Check if caller is the direct company owner
          if (allowedRoles.includes("EMPLOYER")) {
            const isOwner = await Company.count({
              where: { id: targetCompanyId, owner_id: req.user.id },
            });
            if (isOwner > 0) {
              hasRole = true;
            }
          }

          // B. Check assigned organizational roles in that company
          if (!hasRole) {
            const companyRole = await CompanyUserRole.findOne({
              where: { user_id: req.user.id, company_id: targetCompanyId },
              include: [{ model: Role, as: "role", attributes: ["name"] }],
            });

            hasRole = Boolean(
              companyRole &&
                companyRole.role &&
                allowedRoles.includes(companyRole.role.name)
            );
          }
          // Note: When targetCompanyId is specified, we NEVER fall back to another company.
        } else {
          // Non-targeted endpoints (e.g. collection GET /my, GET /all)
          // Strictly restricted to read-only queries or resource-bound mutations where downstream service layers filter by authorized tenant
          const isReadOnly = req.method === "GET";
          const hasResourceIdentifier = Boolean(
            req.params?.id ||
              req.params?.jobId ||
              req.params?.applicationId ||
              req.body?.application_id ||
              req.body?.applicationId ||
              req.body?.job_id ||
              req.body?.jobId
          );

          if (isReadOnly || hasResourceIdentifier) {
            // Check if user owns at least one company
            if (allowedRoles.includes("EMPLOYER")) {
              const ownedCount = await Company.count({
                where: { owner_id: req.user.id },
              });
              if (ownedCount > 0) {
                hasRole = true;
              }
            }

            if (!hasRole) {
              const companyRoles = await CompanyUserRole.findAll({
                where: { user_id: req.user.id },
                include: [{ model: Role, as: "role", attributes: ["name"] }],
              });

              hasRole = companyRoles.some(
                (cr) => cr.role && allowedRoles.includes(cr.role.name)
              );
            }
          }
        }
      }

      if (!hasRole) {
        return res.status(403).json({
          success: false,
          message: "You do not have permission to perform this action",
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

module.exports = authorize;
