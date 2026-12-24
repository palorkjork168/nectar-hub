const { Op } = require("sequelize");
const sequelize = require("../config/database");
const { Company, CompanyUserRole, Job, User, Role } = require("../models");
const authorizationService = require("./authorization.service");
const auditService = require("./audit.service");
const settingsService = require("./settings.service");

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

  // Someone turned down before is always reviewed, even when approval is automatic
  const { companyApprovalRequired } = await settingsService.getSettings();
  const wasRejected = (await Company.count({ where: { owner_id: userId, status: "REJECTED" } })) > 0;
  const status = companyApprovalRequired || wasRejected ? "PENDING" : "ACTIVE";

  // The owner needs the EMPLOYER role to reach the employer portal, so both succeed or neither does
  const company = await sequelize.transaction(async (transaction) => {
    const created = await Company.create(
      { ...companyData, owner_id: userId, status },
      { transaction }
    );
    const employerRole = await Role.findOne({ where: { name: "EMPLOYER" }, transaction });
    const owner = await User.findByPk(userId, { transaction });
    await owner.addRole(employerRole, { transaction });
    return created;
  });

  if (auditService && req) {
    auditService.recordAuditEvent({
      companyId: company.id,
      actorUserId: userId,
      action: "COMPANY_REGISTERED",
      entityType: "Company",
      entityId: company.id,
      description: `New company "${company.name}" registered with status ${status}.`,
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
  const { companyApprovalRequired } = await settingsService.getSettings();
  if (!isAdmin && companyApprovalRequired && company.status === "ACTIVE") {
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
