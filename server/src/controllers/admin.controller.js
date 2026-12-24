const { Op } = require("sequelize");
const {
  User,
  Company,
  Job,
  Application,
  Role,
  UserRole,
  AuditLog,
  Category,
  ModerationReport,
} = require("../models");
const auditService = require("../services/audit.service");
const authService = require("../services/auth.service");
const settingsService = require("../services/settings.service");
const { openJobWhere } = require("../utils/jobVisibility");

/**
 * Phase 2: Super Admin Dashboard Overview
 * Strictly complies with privacy rules: Aggregated metrics only,
 * no private candidate CVs, interview conversations, or confidential messages.
 */
exports.getDashboardStats = async (req, res, next) => {
  try {
    // Company metrics
    const totalCompanies = await Company.count();
    const pendingCompanies = await Company.count({ where: { status: "PENDING" } });
    const activeCompanies = await Company.count({ where: { status: "ACTIVE" } });
    const suspendedCompanies = await Company.count({ where: { status: "SUSPENDED" } });

    // User metrics
    const totalUsers = await User.count();
    const jobSeekerRole = await Role.findOne({ where: { name: "JOB_SEEKER" } });
    const employerRole = await Role.findOne({ where: { name: "EMPLOYER" } });

    const totalJobSeekers = jobSeekerRole
      ? await UserRole.count({ where: { role_id: jobSeekerRole.id } })
      : await User.count({ where: { status: "ACTIVE" } });

    const totalCompanyAdmins = employerRole
      ? await UserRole.count({ where: { role_id: employerRole.id } })
      : await Company.count({ distinct: true, col: "owner_id" });

    // Job vacancy metrics
    const totalJobs = await Job.count();
    const { jobAutoExpireDays } = await settingsService.getSettings();
    const activeJobs = await Job.count({ where: openJobWhere(jobAutoExpireDays) });
    const draftJobs = await Job.count({ where: { status: "DRAFT" } });
    const closedJobs = await Job.count({ where: { status: "CLOSED" } });

    // Aggregated applications (counts only, no confidential candidate CV data)
    const totalApplications = await Application.count();
    const pendingApplications = await Application.count({ where: { status: "PENDING" } });

    // Pending company approvals queue
    const pendingApprovalQueue = await Company.findAll({
      where: { status: "PENDING" },
      limit: 6,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: User,
          as: "owner",
          attributes: ["id", "first_name", "last_name", "email", "phone"],
        },
      ],
    });

    // Recently registered companies
    const recentCompanies = await Company.findAll({
      limit: 5,
      order: [["createdAt", "DESC"]],
      attributes: ["id", "name", "logo_url", "industry", "city", "status", "createdAt"],
    });

    // Recently published jobs
    const recentJobs = await Job.findAll({
      limit: 5,
      order: [["createdAt", "DESC"]],
      attributes: ["id", "title", "employment_type", "location", "status", "createdAt"],
      include: [
        {
          model: Company,
          attributes: ["id", "name", "logo_url"],
        },
      ],
    });

    // Reported items count (Moderation alerts)
    const pendingReportsCount = await ModerationReport.count({ where: { status: "PENDING" } }).catch(() => 0);

    // Recent administrative audit activity
    const recentAuditLogs = await AuditLog.findAll({
      limit: 6,
      order: [["created_at", "DESC"]],
      include: [
        {
          model: User,
          as: "actor",
          attributes: ["id", "first_name", "last_name", "email"],
        },
      ],
    });

    res.json({
      success: true,
      data: {
        metrics: {
          companies: {
            total: totalCompanies,
            pending: pendingCompanies,
            active: activeCompanies,
            suspended: suspendedCompanies,
          },
          users: {
            total: totalUsers,
            job_seekers: totalJobSeekers,
            company_admins: totalCompanyAdmins,
          },
          jobs: {
            total: totalJobs,
            active: activeJobs,
            draft: draftJobs,
            closed: closedJobs,
          },
          applications: {
            total: totalApplications,
            pending: pendingApplications,
          },
          reports: {
            pending: pendingReportsCount,
          },
        },
        pending_companies: pendingApprovalQueue,
        recent_companies: recentCompanies,
        recent_jobs: recentJobs,
        recent_audit_logs: recentAuditLogs,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Phase 3: Company Management
 */
exports.getAllCompanies = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (parsedPage - 1) * parsedLimit;

    const where = {};
    if (status && status !== "ALL") {
      where.status = status.toUpperCase();
    }

    if (search && search.trim()) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search.trim()}%` } },
        { email: { [Op.iLike]: `%${search.trim()}%` } },
        { city: { [Op.iLike]: `%${search.trim()}%` } },
        { industry: { [Op.iLike]: `%${search.trim()}%` } },
      ];
    }

    const { rows, count } = await Company.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit: parsedLimit,
      offset,
      include: [
        {
          model: User,
          as: "owner",
          attributes: ["id", "first_name", "last_name", "email", "phone"],
        },
        {
          model: Job,
          attributes: ["id", "status"],
          required: false,
        },
      ],
      distinct: true,
    });

    const companies = rows.map((comp) => {
      const allJobs = comp.Jobs || [];
      const publishedJobs = allJobs.filter((j) => j.status === "PUBLISHED").length;
      return {
        id: comp.id,
        name: comp.name,
        description: comp.description,
        logo_url: comp.logo_url,
        website: comp.website,
        email: comp.email,
        phone: comp.phone,
        address: comp.address,
        city: comp.city,
        country: comp.country,
        industry: comp.industry,
        company_size: comp.company_size,
        status: comp.status || "PENDING",
        owner: comp.owner
          ? {
              id: comp.owner.id,
              name: `${comp.owner.first_name || ""} ${comp.owner.last_name || ""}`.trim() || comp.owner.email,
              email: comp.owner.email,
              phone: comp.owner.phone,
            }
          : null,
        total_jobs: allJobs.length,
        published_jobs: publishedJobs,
        created_at: comp.createdAt,
      };
    });

    res.json({
      success: true,
      data: {
        companies,
        pagination: {
          total: count,
          page: parsedPage,
          limit: parsedLimit,
          totalPages: Math.ceil(count / parsedLimit) || 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getCompanyById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const company = await Company.findByPk(id, {
      include: [
        {
          model: User,
          as: "owner",
          attributes: ["id", "first_name", "last_name", "email", "phone", "avatar_url"],
        },
        {
          model: Job,
          attributes: ["id", "title", "employment_type", "location", "status", "createdAt"],
        },
      ],
    });

    if (!company) {
      return res.status(404).json({ success: false, message: "Company not found" });
    }

    res.json({
      success: true,
      data: company,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateCompanyStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    const allowedStatuses = ["PENDING", "ACTIVE", "SUSPENDED", "REJECTED"];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${allowedStatuses.join(", ")}`,
      });
    }

    if ((status === "SUSPENDED" || status === "PENDING" || status === "REJECTED") && !reason) {
      return res.status(400).json({
        success: false,
        message: "A justification reason is required when suspending, rejecting, or setting company to pending review.",
      });
    }

    const company = await Company.findByPk(id);
    if (!company) {
      return res.status(404).json({
        success: false,
        message: "Company not found",
      });
    }

    const previousStatus = company.status;
    const updatePayload = { status };
    if (status === "REJECTED") {
      updatePayload.rejection_reason = reason;
    } else if (status === "ACTIVE") {
      updatePayload.rejection_reason = null;
    }
    await company.update(updatePayload);

    // If company is approved (ACTIVE), ensure the primary registered owner has the EMPLOYER role
    if (status === "ACTIVE" && company.owner_id) {
      const employerRole = await Role.findOne({ where: { name: "EMPLOYER" } });
      if (employerRole) {
        await UserRole.findOrCreate({
          where: { user_id: company.owner_id, role_id: employerRole.id },
        });
      }
    }

    // If suspended, delist all active job postings immediately
    if (status === "SUSPENDED") {
      await Job.update(
        { status: "CLOSED" },
        { where: { company_id: company.id, status: "PUBLISHED" } }
      );
    }

    // Record immutable audit event
    auditService.recordAuditEvent({
      companyId: company.id,
      actorUserId: req.user?.id,
      action: status === "ACTIVE" ? "COMPANY_APPROVED" : status === "SUSPENDED" ? "COMPANY_SUSPENDED" : status === "REJECTED" ? "COMPANY_REJECTED" : "COMPANY_STATUS_UPDATED",
      entityType: "Company",
      entityId: company.id,
      description: `Company "${company.name}" status changed from ${previousStatus} to ${status}. Reason: ${reason || "Super Admin administrative verification"}`,
      metadata: { previousStatus, newStatus: status, reason },
      req,
    });

    res.json({
      success: true,
      message: `Company status updated to ${status}`,
      data: {
        company,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateCompanyDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, website, email, phone, address, city, country, industry, company_size } = req.body;

    const company = await Company.findByPk(id);
    if (!company) {
      return res.status(404).json({ success: false, message: "Company not found" });
    }

    await company.update({
      name: name !== undefined ? name : company.name,
      description: description !== undefined ? description : company.description,
      website: website !== undefined ? website : company.website,
      email: email !== undefined ? email : company.email,
      phone: phone !== undefined ? phone : company.phone,
      address: address !== undefined ? address : company.address,
      city: city !== undefined ? city : company.city,
      country: country !== undefined ? country : company.country,
      industry: industry !== undefined ? industry : company.industry,
      company_size: company_size !== undefined ? company_size : company_size,
    });

    auditService.recordAuditEvent({
      companyId: company.id,
      actorUserId: req.user?.id,
      action: "COMPANY_UPDATED",
      entityType: "Company",
      entityId: company.id,
      description: `Company "${company.name}" profile details updated by Super Admin`,
      metadata: { updatedFields: req.body },
      req,
    });

    res.json({
      success: true,
      message: "Company details updated successfully",
      data: company,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Phase 4: User Management (Job Seekers & Company Admins)
 */
exports.getUsers = async (req, res, next) => {
  try {
    const { type, status, search, page = 1, limit = 20 } = req.query;
    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (parsedPage - 1) * parsedLimit;

    const where = {};
    if (status && status !== "ALL") {
      where.status = status.toUpperCase();
    }

    if (search && search.trim()) {
      where[Op.or] = [
        { first_name: { [Op.iLike]: `%${search.trim()}%` } },
        { last_name: { [Op.iLike]: `%${search.trim()}%` } },
        { email: { [Op.iLike]: `%${search.trim()}%` } },
        { phone: { [Op.iLike]: `%${search.trim()}%` } },
      ];
    }

    const roleIncludeWhere = {};
    if (type === "JOB_SEEKER") {
      roleIncludeWhere.name = "JOB_SEEKER";
    } else if (type === "COMPANY_ADMIN") {
      roleIncludeWhere.name = "EMPLOYER";
    }

    const { rows, count } = await User.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit: parsedLimit,
      offset,
      attributes: ["id", "first_name", "last_name", "email", "phone", "avatar_url", "status", "createdAt"],
      include: [
        {
          model: Role,
          through: { attributes: [] },
          attributes: ["id", "name"],
          where: Object.keys(roleIncludeWhere).length > 0 ? roleIncludeWhere : undefined,
          required: Object.keys(roleIncludeWhere).length > 0,
        },
      ],
      distinct: true,
    });

    // Resolve affiliated companies for company admins
    const usersWithAffiliation = await Promise.all(
      rows.map(async (u) => {
        const plainUser = u.toJSON();
        const isEmployer = plainUser.Roles?.some((r) => r.name === "EMPLOYER");
        if (isEmployer) {
          const comp = await Company.findOne({
            where: { owner_id: u.id },
            attributes: ["id", "name", "status", "logo_url"],
          });
          plainUser.Company = comp || null;
        } else {
          plainUser.Company = null;
        }
        return plainUser;
      })
    );

    res.json({
      success: true,
      data: {
        users: usersWithAffiliation,
        pagination: {
          total: count,
          page: parsedPage,
          limit: parsedLimit,
          totalPages: Math.ceil(count / parsedLimit) || 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    const allowedStatuses = ["ACTIVE", "INACTIVE", "SUSPENDED"];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${allowedStatuses.join(", ")}`,
      });
    }

    if (id === req.user.id && status !== "ACTIVE") {
      return res.status(400).json({
        success: false,
        message: "Safety constraint: Super Admins cannot suspend or deactivate their own active account.",
      });
    }

    if ((status === "SUSPENDED" || status === "INACTIVE") && !reason) {
      return res.status(400).json({
        success: false,
        message: "A justification reason is required when suspending or deactivating a user account.",
      });
    }

    const targetUser = await User.findByPk(id, {
      attributes: ["id", "first_name", "last_name", "email", "status"],
    });

    if (!targetUser) {
      return res.status(404).json({ success: false, message: "User account not found" });
    }

    const previousStatus = targetUser.status;
    await targetUser.update({ status });

    // Invalidate active sessions upon suspension or deactivation
    if (status === "SUSPENDED" || status === "INACTIVE") {
      await targetUser.increment("token_version");
    }

    auditService.recordAuditEvent({
      companyId: null,
      actorUserId: req.user?.id,
      action: `USER_${status}`,
      entityType: "User",
      entityId: targetUser.id,
      description: `Account for ${targetUser.email} status changed from ${previousStatus} to ${status}. Reason: ${reason || "Administrative update"}`,
      metadata: { previousStatus, newStatus: status, reason },
      req,
    });

    res.json({
      success: true,
      message: `Account status updated to ${status}`,
      data: targetUser,
    });
  } catch (error) {
    next(error);
  }
};

exports.resetUserPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    const targetUser = await User.findByPk(id);

    if (!targetUser) {
      return res.status(404).json({ success: false, message: "User account not found" });
    }

    // Sign the user out everywhere first; the reset link is tied to the new token version
    await targetUser.increment("token_version");
    await targetUser.reload();
    const delivery = await authService.sendPasswordReset(targetUser);

    if (!delivery.success) {
      return res.status(502).json({
        success: false,
        message: `${targetUser.email} was signed out, but the reset email could not be sent. Check the email settings and try again.`,
      });
    }

    auditService.recordAuditEvent({
      companyId: null,
      actorUserId: req.user?.id,
      action: "USER_PASSWORD_RESET_DISPATCHED",
      entityType: "User",
      entityId: targetUser.id,
      description: `Password reset link sent to ${targetUser.email}`,
      metadata: { targetEmail: targetUser.email },
      req,
    });

    res.json({
      success: true,
      message: `Password reset link sent to ${targetUser.email}.`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Phase 5: Job Listing Moderation
 */
exports.getAllJobs = async (req, res, next) => {
  try {
    const { status, company_id, employment_type, search, page = 1, limit = 20 } = req.query;
    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (parsedPage - 1) * parsedLimit;

    const where = {};
    if (status && status !== "ALL") {
      where.status = status.toUpperCase();
    }
    if (company_id) {
      where.company_id = company_id;
    }
    if (employment_type && employment_type !== "ALL") {
      where.employment_type = employment_type.toUpperCase();
    }

    if (search && search.trim()) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${search.trim()}%` } },
        { location: { [Op.iLike]: `%${search.trim()}%` } },
      ];
    }

    const { rows, count } = await Job.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit: parsedLimit,
      offset,
      include: [
        {
          model: Company,
          attributes: ["id", "name", "logo_url", "city", "country", "industry", "status"],
        },
        {
          model: Application,
          attributes: ["id"],
          required: false,
        },
      ],
      distinct: true,
    });

    const jobs = rows.map((j) => {
      const plain = j.toJSON();
      plain.applicant_count = plain.Applications ? plain.Applications.length : 0;
      delete plain.Applications;
      return plain;
    });

    res.json({
      success: true,
      data: {
        jobs,
        pagination: {
          total: count,
          page: parsedPage,
          limit: parsedLimit,
          totalPages: Math.ceil(count / parsedLimit) || 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateJobModeration = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    const allowedStatuses = ["PUBLISHED", "CLOSED", "DRAFT"];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${allowedStatuses.join(", ")}`,
      });
    }

    if (status === "CLOSED" && !reason) {
      return res.status(400).json({
        success: false,
        message: "A moderation justification reason is required when delisting or closing a job.",
      });
    }

    const job = await Job.findByPk(id, {
      include: [{ model: Company, attributes: ["id", "name"] }],
    });

    if (!job) {
      return res.status(404).json({ success: false, message: "Job listing not found" });
    }

    const previousStatus = job.status;
    await job.update({ status });

    auditService.recordAuditEvent({
      companyId: job.company_id,
      actorUserId: req.user?.id,
      action: status === "CLOSED" ? "JOB_DELISTED" : "JOB_STATUS_UPDATED",
      entityType: "Job",
      entityId: job.id,
      description: `Job "${job.title}" (${job.Company?.name || "Company"}) status changed from ${previousStatus} to ${status}. Reason: ${reason || "Moderation action"}`,
      metadata: { previousStatus, newStatus: status, reason },
      req,
    });

    res.json({
      success: true,
      message: `Job status updated to ${status}`,
      data: job,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Phase 6: Categories and Taxonomy Management
 */
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.findAll({
      order: [["name", "ASC"]],
    });

    // Count jobs associated with each category
    const categoriesWithCounts = await Promise.all(
      categories.map(async (cat) => {
        const plain = cat.toJSON();
        plain.jobs_count = await Job.count({ where: { category_id: cat.id } });
        return plain;
      })
    );

    res.json({
      success: true,
      data: categoriesWithCounts,
    });
  } catch (error) {
    next(error);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { name, description, icon } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: "Category name is required" });
    }

    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

    const exists = await Category.findOne({ where: { slug } });
    if (exists) {
      return res.status(400).json({ success: false, message: "Category with this name already exists" });
    }

    const category = await Category.create({
      name: name.trim(),
      slug,
      description: description || null,
      icon: icon || "Briefcase",
      is_active: true,
    });

    auditService.recordAuditEvent({
      companyId: null,
      actorUserId: req.user?.id,
      action: "CATEGORY_CREATED",
      entityType: "Category",
      entityId: category.id,
      description: `Category "${category.name}" created`,
      metadata: { name: category.name, slug },
      req,
    });

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, icon, is_active } = req.body;

    const category = await Category.findByPk(id);
    if (!category) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    let slug = category.slug;
    if (name && name.trim() !== category.name) {
      slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    }

    await category.update({
      name: name !== undefined ? name.trim() : category.name,
      slug,
      description: description !== undefined ? description : category.description,
      icon: icon !== undefined ? icon : category.icon,
      is_active: is_active !== undefined ? is_active : category.is_active,
    });

    auditService.recordAuditEvent({
      companyId: null,
      actorUserId: req.user?.id,
      action: "CATEGORY_UPDATED",
      entityType: "Category",
      entityId: category.id,
      description: `Category "${category.name}" updated`,
      metadata: { id, name, is_active },
      req,
    });

    res.json({
      success: true,
      message: "Category updated successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Phase 7: Reports and Moderation Center
 */
exports.getReports = async (req, res, next) => {
  try {
    const { status = "ALL", entity_type = "ALL" } = req.query;
    const where = {};
    if (status !== "ALL") where.status = status;
    if (entity_type !== "ALL") where.entity_type = entity_type;

    const reports = await ModerationReport.findAll({
      where,
      order: [["createdAt", "DESC"]],
    });

    res.json({
      success: true,
      data: reports,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, investigation_notes, action_taken } = req.body;

    const report = await ModerationReport.findByPk(id);
    if (!report) {
      return res.status(404).json({ success: false, message: "Moderation report not found" });
    }

    await report.update({
      status: status || report.status,
      investigation_notes: investigation_notes !== undefined ? investigation_notes : report.investigation_notes,
      action_taken: action_taken !== undefined ? action_taken : report.action_taken,
      resolved_by: req.user?.id,
    });

    auditService.recordAuditEvent({
      companyId: null,
      actorUserId: req.user?.id,
      action: "REPORT_MODERATED",
      entityType: "ModerationReport",
      entityId: report.id,
      description: `Moderation report #${report.id.substring(0, 8)} status set to ${status || report.status}`,
      metadata: { status, investigation_notes, action_taken },
      req,
    });

    res.json({
      success: true,
      message: "Report updated successfully",
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Phase 8: Platform Audit Logs (Read-only tamper-evident)
 */
exports.getAllAuditLogs = async (req, res, next) => {
  try {
    const { company_id, action, entity_type, search, from, to, page = 1, limit = 25 } = req.query;
    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));
    const offset = (parsedPage - 1) * parsedLimit;

    const where = {};
    if (company_id) where.company_id = company_id;
    if (action) where.action = action.toUpperCase();
    if (entity_type) where.entity_type = entity_type.toUpperCase();

    if (from || to) {
      where.created_at = {};
      if (from) {
        const fromDate = new Date(from);
        if (!isNaN(fromDate.getTime())) where.created_at[Op.gte] = fromDate;
      }
      if (to) {
        const toDate = new Date(to);
        if (!isNaN(toDate.getTime())) {
          toDate.setHours(23, 59, 59, 999);
          where.created_at[Op.lte] = toDate;
        }
      }
    }

    if (search && typeof search === "string" && search.trim()) {
      where[Op.or] = [
        { description: { [Op.iLike]: `%${search.trim()}%` } },
        { action: { [Op.iLike]: `%${search.trim()}%` } },
        { entity_type: { [Op.iLike]: `%${search.trim()}%` } },
      ];
    }

    const { rows, count } = await AuditLog.findAndCountAll({
      where,
      order: [["created_at", "DESC"]],
      limit: parsedLimit,
      offset,
      include: [
        {
          model: User,
          as: "actor",
          attributes: ["id", "first_name", "last_name", "email", "avatar_url"],
        },
        {
          model: Company,
          as: "company",
          attributes: ["id", "name", "logo_url"],
        },
      ],
    });

    res.json({
      success: true,
      data: rows,
      pagination: {
        total: count,
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.ceil(count / parsedLimit) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Phase 9: Platform Settings
 */
exports.getPlatformSettings = async (req, res, next) => {
  try {
    const settings = await settingsService.listSettings();

    res.json({
      success: true,
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};

exports.updatePlatformSettings = async (req, res, next) => {
  try {
    const { settings } = req.body; // Array of { key, value }
    if (!Array.isArray(settings)) {
      return res.status(400).json({ success: false, message: "settings must be an array of key-value pairs" });
    }

    const updated = await settingsService.updateSettings(settings, req.user.id);

    auditService.recordAuditEvent({
      companyId: null,
      actorUserId: req.user?.id,
      action: "PLATFORM_SETTINGS_UPDATED",
      entityType: "PlatformSetting",
      entityId: null,
      description: "Platform-wide operational settings updated by Super Admin",
      metadata: { settings },
      req,
    });

    res.json({
      success: true,
      message: "Platform settings updated successfully",
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};
