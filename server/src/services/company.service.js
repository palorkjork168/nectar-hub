const { Op } = require("sequelize");
const { Company, CompanyUserRole, Job, User, Role } = require("../models");
const authorizationService = require("./authorization.service");
const auditService = require("./audit.service");

const createCompany = async (userId, companyData, req) => {
  const existingCompany = await Company.findOne({
    where: {
      owner_id: userId,
      status: { [Op.ne]: "REJECTED" },
    },
  });

  if (existingCompany) {
    const error = new Error("You already have an active or pending company registered.");
    error.statusCode = 400;
    throw error;
  }

  const company = await Company.create({
    ...companyData,
    owner_id: userId,
    status: "PENDING",
  });

  // Assign EMPLOYER platform role so the applicant can access employer portal and view verification status
  try {
    const employerRole = await Role.findOne({ where: { name: "EMPLOYER" } });
    if (employerRole) {
      const user = await User.findByPk(userId);
      if (user && typeof user.addRole === "function") {
        await user.addRole(employerRole);
      }
    }
  } catch (err) {
    console.error("Failed to associate EMPLOYER role during company creation:", err.message);
  }

  if (auditService && req) {
    auditService.recordAuditEvent({
      companyId: company.id,
      actorUserId: userId,
      action: "COMPANY_REGISTERED",
      entityType: "Company",
      entityId: company.id,
      description: `New company "${company.name}" registered and placed in Super Admin review queue.`,
      metadata: { registrationNumber: company.business_registration_number },
      req,
    });
  }

  return company;
};

const getMyCompanies = async (userOrId) => {
  const isUserObj = typeof userOrId === "object" && userOrId !== null;
  const userId = isUserObj ? userOrId.id : userOrId;
  const isAdmin = isUserObj ? authorizationService.isAdmin(userOrId) : false;

  let whereClause;
  if (isAdmin) {
    whereClause = undefined;
  } else {
    const assignedRoles = userId
      ? await CompanyUserRole.findAll({
          where: { user_id: userId },
          attributes: ["company_id"],
        })
      : [];
    const companyIds = assignedRoles.map((r) => r.company_id).filter(Boolean);

    if (companyIds.length > 0) {
      whereClause = {
        [Op.or]: [{ owner_id: userId }, { id: companyIds }],
      };
    } else {
      whereClause = { owner_id: userId };
    }
  }

  const companies = await Company.findAll({
    where: whereClause,
    order: [["created_at", "DESC"]],
  });

  return companies;
};

const updateCompany = async (companyId, user, companyData, req) => {
  const company = await Company.findByPk(companyId);

  if (!company) {
    const error = new Error("Company not found");
    error.statusCode = 404;
    throw error;
  }

  const userRoles = (user?.Roles || []).map((r) => r.name);
  const isAdmin = userRoles.includes("ADMIN");
  const isOwner = company.owner_id === user.id;

  if (!isAdmin && !isOwner) {
    const error = new Error("You do not have permission to update this company");
    error.statusCode = 403;
    throw error;
  }

  const patch = { ...companyData };
  let requiresReVerification = false;

  // Sensitive modifications by Company Admin trigger re-verification
  if (!isAdmin && company.status === "ACTIVE") {
    const nameChanged = patch.name && patch.name.trim() !== company.name.trim();
    const regNumChanged =
      patch.business_registration_number &&
      patch.business_registration_number.trim() !== (company.business_registration_number || "").trim();

    if (nameChanged || regNumChanged) {
      patch.status = "PENDING";
      patch.resubmitted_at = new Date();
      requiresReVerification = true;
    }
  }

  await company.update(patch);

  if (auditService && req) {
    auditService.recordAuditEvent({
      companyId: company.id,
      actorUserId: user.id,
      action: requiresReVerification ? "COMPANY_REVERIFICATION_TRIGGERED" : "COMPANY_UPDATED",
      entityType: "Company",
      entityId: company.id,
      description: requiresReVerification
        ? `Company "${company.name}" updated sensitive registration details. Status returned to PENDING for review.`
        : `Company "${company.name}" profile details updated.`,
      metadata: { requiresReVerification, patch },
      req,
    });
  }

  return { company, requiresReVerification };
};

const resubmitCompany = async (companyId, user, companyData, req) => {
  const company = await Company.findByPk(companyId);

  if (!company) {
    const error = new Error("Company not found");
    error.statusCode = 404;
    throw error;
  }

  if (company.owner_id !== user.id) {
    const error = new Error("You do not have permission to resubmit this company");
    error.statusCode = 403;
    throw error;
  }

  if (company.status !== "REJECTED" && company.status !== "PENDING") {
    const error = new Error("Only rejected or pending company registrations can be resubmitted.");
    error.statusCode = 400;
    throw error;
  }

  await company.update({
    ...companyData,
    status: "PENDING",
    rejection_reason: null,
    resubmitted_at: new Date(),
  });

  if (auditService && req) {
    auditService.recordAuditEvent({
      companyId: company.id,
      actorUserId: user.id,
      action: "COMPANY_RESUBMITTED",
      entityType: "Company",
      entityId: company.id,
      description: `Rejected company "${company.name}" amended details and resubmitted for Super Admin approval.`,
      metadata: { resubmittedAt: new Date() },
      req,
    });
  }

  return company;
};

module.exports = {
  createCompany,
  getMyCompanies,
  updateCompany,
  resubmitCompany,
};
