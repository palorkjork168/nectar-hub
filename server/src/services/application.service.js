const {
  Application,
  Job,
  Company,
  User,
  UserProfile,
  UserSkill,
  Education,
  Experience,
  EmployeeProfile,
  EmploymentRecord,
  Role,
  Department,
  Position,
  Interview,
  Message,
  CompanyUserRole,
  Permission,
} = require("../models");
const { Op } = require("sequelize");
const sequelize = require("../config/database");
const cloudinary = require("../config/cloudinary");
const auditService = require("./audit.service");
const authorizationService = require("./authorization.service");
const notificationService = require("./notification.service");
const employmentService = require("./employment.service");
const emailService = require("./email.service");
const NOTIFICATION_TYPES = require("../constants/notificationTypes");

const applyForJob = async (
  jobId,
  user,
  applicationData
) => {
  const job = await Job.findByPk(jobId, {
    include: [{ model: Company, attributes: ["id", "name"] }],
  });

  if (!job) {
    const error = new Error("Job not found");
    error.statusCode = 404;
    throw error;
  }

  if (job.status !== "PUBLISHED") {
    const error = new Error(
      "This job is not available for applications"
    );
    error.statusCode = 400;
    throw error;
  }

  const alreadyApplied = await Application.findOne({
    where: {
      job_id: jobId,
      user_id: user.id,
    },
  });

  if (alreadyApplied) {
    const error = new Error(
      "You have already applied for this job"
    );
    error.statusCode = 409;
    throw error;
  }

  const fullUser = await User.findByPk(user.id, {
    include: [
      { model: UserProfile },
      { model: UserSkill },
      { model: Education },
      { model: Experience },
    ],
  });

  const candidate_snapshot = {
    name: `${fullUser.first_name || ""} ${fullUser.last_name || ""}`.trim() || fullUser.email,
    email: fullUser.email,
    phone: fullUser.phone || null,
    avatar_url: fullUser.avatar_url || null,
    bio: fullUser.UserProfile?.bio || null,
    location: fullUser.UserProfile?.location || null,
    website: fullUser.UserProfile?.website || null,
    skills: fullUser.UserSkills?.map((s) => s.skill_name) || [],
    education: fullUser.Education?.map((e) => ({
      institution: e.institution,
      degree: e.degree,
      field_of_study: e.field_of_study,
      start_date: e.start_date,
      end_date: e.end_date,
    })) || [],
    experience: fullUser.Experiences?.map((e) => ({
      company: e.company,
      position: e.position,
      start_date: e.start_date,
      end_date: e.end_date,
      description: e.description,
    })) || [],
  };

  const initialTimeline = [
    {
      stage: "APPLIED",
      changed_at: new Date().toISOString(),
      changed_by: user.id,
      notes: "Application submitted",
    },
  ];

  const application = await Application.create({
    job_id: jobId,
    user_id: user.id,
    cover_letter: applicationData.cover_letter || null,
    cv_url: applicationData.cv_url || null,
    candidate_snapshot,
    timeline: initialTimeline,
    custom_data: applicationData.custom_data || null,
  });

  // Notify company owner & recruiters
  try {
    const recipients = await notificationService.getCompanyRecipients(
      job.company_id,
      "applicants.view"
    );
    const candidateName = `${user.first_name || ""} ${user.last_name || ""}`.trim() || "A candidate";
    await notificationService.notifyUsers(recipients, {
      type: NOTIFICATION_TYPES.APPLICATION_RECEIVED,
      title: "New Job Application",
      message: `${candidateName} applied for ${job.title}.`,
      link: `/employer/jobs/${job.id}/applicants`,
      metadata: {
        job_id: job.id,
        application_id: application.id,
        candidate_id: user.id,
      },
      actorId: user.id,
    });
  } catch (err) {
    console.error("Failed to send application notification:", err);
  }

  // Asynchronous non-blocking candidate confirmation email
  emailService
    .sendTemplateEmail("applicationSubmitted", user.email, {
      candidateName: `${user.first_name || ""} ${user.last_name || ""}`.trim() || "Candidate",
      jobTitle: job.title,
      companyName: job.Company?.name || "the employer",
    })
    .catch((err) => console.error("Application submitted email delivery failed:", err.message));

  return application;
};

const getMyApplications = async (userId) => {
  const applications = await Application.findAll({
    where: {
      user_id: userId,
    },

    include: [
      {
        model: Job,
        include: [
          {
            model: Company,
            attributes: [
              "id",
              "name",
              "logo_url",
              "city",
              "country",
            ],
          },
        ],
      },
    ],

    order: [["created_at", "DESC"]],
  });

  return applications;
};

const getJobApplications = async (
  jobId,
  user
) => {
  const job = await Job.findByPk(jobId, {
    include: [
      {
        model: Company,
        attributes: ["id", "owner_id"],
      },
    ],
  });

  if (!job) {
    const error = new Error("Job not found");
    error.statusCode = 404;
    throw error;
  }

  const hasPerm = await authorizationService.hasCompanyPermission(
    user,
    job.Company.id,
    "applicants.view"
  );

  if (!hasPerm) {
    const error = new Error(
      "You do not have permission to view these applications"
    );
    error.statusCode = 403;
    throw error;
  }


const applications = await Application.findAll({
  where: {
    job_id: jobId,
  },

  include: [
    {
      model: User,
      as: "applicant",

      attributes: [
        "id",
        "first_name",
        "last_name",
        "email",
      ],

      include: [
        {
          model: UserProfile,
        },

        {
          model: UserSkill,
        },

        {
          model: Education,
        },

        {
          model: Experience,
        },

        {
          model: EmployeeProfile,
          as: "employeeProfile",
          required: false,
        },
      ],
    },
  ],

  order: [
    ["created_at", "DESC"],
  ],
});

  return applications;
};

const updateApplicationStatus = async (
  applicationId,
  user,
  status,
  options = {}
) => {
  const application = await Application.findByPk(
    applicationId,
    {
      include: [
        {
          model: Job,
          include: [
            {
              model: Company,
              attributes: ["id", "name", "owner_id", "status"],
            },
          ],
        },
        {
          model: User,
          as: "applicant",
          attributes: ["id", "email", "first_name", "last_name", "email_notifications_enabled"],
        },
      ],
    }
  );

  if (!application) {
    const error = new Error("Application not found");
    error.statusCode = 404;
    throw error;
  }

  if (application.Job?.Company?.status !== "ACTIVE") {
    const error = new Error(
      `Cannot update applicant status while company status is ${application.Job?.Company?.status}. Your company account must be approved first.`
    );
    error.statusCode = 403;
    throw error;
  }

  const hasPerm = await authorizationService.hasCompanyPermission(
    user,
    application.Job.Company.id,
    "applicants.update_status"
  );

  if (!hasPerm) {
    const error = new Error(
      "You do not have permission to update this application"
    );
    error.statusCode = 403;
    throw error;
  }

  const oldStatus = application.status;
  if (oldStatus !== status) {
    const currentTimeline = Array.isArray(application.timeline)
      ? [...application.timeline]
      : [];

    currentTimeline.push({
      stage: status,
      changed_at: new Date().toISOString(),
      changed_by: user.id,
      notes: options.rejection_reason || options.notes || null,
    });

    const updateFields = {
      status,
      timeline: currentTimeline,
    };

    if (status === "REJECTED") {
      updateFields.rejection_reason = options.rejection_reason || null;
    }

    await application.update(updateFields);

    // Notify candidate about status update
    try {
      const jobTitle = application.Job?.title || "your application";
      let statusTitle = "Application Update";
      let statusMsg = `Your application status for ${jobTitle} is now ${status}.`;

      if (status === "REVIEWING") {
        statusTitle = "Application Under Review";
        statusMsg = `Your application for ${jobTitle} is currently under review.`;
      } else if (status === "INTERVIEW") {
        statusTitle = "Interview Stage";
        statusMsg = `You have progressed to the interview stage for ${jobTitle}.`;
      } else if (status === "ACCEPTED") {
        statusTitle = "Application Accepted";
        statusMsg = `Congratulations! Your application for ${jobTitle} has been accepted.`;
      } else if (status === "REJECTED") {
        statusTitle = "Application Update";
        statusMsg = `Thank you for your interest. Your application for ${jobTitle} was not selected.`;
      }

      await notificationService.notifyUser({
        userId: application.user_id,
        type: NOTIFICATION_TYPES.APPLICATION_STATUS_CHANGED,
        title: statusTitle,
        message: statusMsg,
        link: "/job-seeker/applications",
        metadata: {
          application_id: application.id,
          job_id: application.Job?.id,
          status,
        },
        deduplicationKey: `app_status_${application.id}_${status}`,
      });
    } catch (err) {
      console.error("Failed to send status notification:", err);
    }

    // Asynchronous non-blocking candidate email notification
    if (application.applicant?.email) {
      emailService
        .sendTemplateEmail("applicationStatusChanged", application.applicant.email, {
          candidateName: `${application.applicant.first_name || ""} ${application.applicant.last_name || ""}`.trim() || "Candidate",
          jobTitle: application.Job?.title || "Position",
          companyName: application.Job?.Company?.name || "the company",
          status,
        })
        .catch((err) => console.error("Application status email delivery failed:", err.message));
    }
  }

  return application;
};

const withdrawApplication = async (applicationId, user) => {
  const application = await Application.findByPk(applicationId, {
    include: [
      {
        model: Job,
        include: [{ model: Company, attributes: ["id", "name", "owner_id"] }],
      },
    ],
  });

  if (!application) {
    const error = new Error("Application not found");
    error.statusCode = 404;
    throw error;
  }

  if (application.user_id !== user.id) {
    const error = new Error("You can only withdraw your own applications");
    error.statusCode = 403;
    throw error;
  }

  if (["HIRED", "REJECTED", "WITHDRAWN"].includes(application.status)) {
    const error = new Error(`Cannot withdraw an application that is already ${application.status}`);
    error.statusCode = 400;
    throw error;
  }

  const currentTimeline = Array.isArray(application.timeline) ? [...application.timeline] : [];
  currentTimeline.push({
    stage: "WITHDRAWN",
    changed_at: new Date().toISOString(),
    changed_by: user.id,
    notes: "Withdrawn by candidate",
  });

  await application.update({
    status: "WITHDRAWN",
    timeline: currentTimeline,
  });

  // Notify employer
  const employerUserId = application.Job?.Company?.owner_id;
  if (employerUserId) {
    try {
      await notificationService.notifyUser({
        userId: employerUserId,
        type: NOTIFICATION_TYPES.APPLICATION_STATUS_UPDATED || "application",
        title: "Application Withdrawn",
        message: `${user.first_name || "A candidate"} has withdrawn their application for ${application.Job?.title || "your job"}.`,
        link: `/employer/applicants/${application.id}`,
        metadata: {
          application_id: application.id,
          job_id: application.job_id,
          status: "WITHDRAWN",
        },
      });
    } catch (e) {
      console.error("Failed to notify employer of application withdrawal:", e.message);
    }
  }

  return application;
};

const getApplicantDetails = async (applicationId, user) => {
  const application = await Application.findOne({
    where: {
      id: applicationId,
    },
    include: [
      {
        model: Job,
        include: [
          {
            model: Company,
            attributes: ["id", "owner_id", "status"],
          },
        ],
      },
      {
        model: User,
        as: "applicant",
        attributes: [
          "id",
          "first_name",
          "last_name",
          "email",
          "phone",
          "avatar_url",
        ],
        include: [
          {
            model: UserProfile,
          },
          {
            model: UserSkill,
          },
          {
            model: Education,
          },
          {
            model: Experience,
          },
          {
            model: EmployeeProfile,
            as: "employeeProfile",
            required: false,
          },
        ],
      },
      {
        model: Interview,
        as: "interviews",
        required: false,
      },
      {
        model: Message,
        as: "messages",
        required: false,
        include: [
          {
            model: User,
            as: "sender",
            attributes: ["id", "first_name", "last_name", "avatar_url"],
          },
        ],
      },
    ],
    order: [
      [{ model: Interview, as: "interviews" }, "scheduled_at", "DESC"],
      [{ model: Message, as: "messages" }, "created_at", "ASC"],
    ],
  });

  if (!application) {
    const error = new Error("Application not found");
    error.statusCode = 404;
    throw error;
  }

  const hasPerm = await authorizationService.hasCompanyPermission(
    user,
    application.Job?.Company?.id,
    "applicants.view"
  );

  if (!hasPerm) {
    const error = new Error(
      "You do not have permission to view this applicant's details"
    );
    error.statusCode = 403;
    throw error;
  }

  return application;
};

const hireApplicant = async (applicationId, user, hiringData = {}) => {
  const application = await Application.findByPk(applicationId, {
    include: [
      {
        model: Job,
        include: [
          {
            model: Company,
            attributes: ["id", "name", "owner_id"],
          },
        ],
      },
      {
        model: User,
        as: "applicant",
        attributes: [
          "id",
          "first_name",
          "last_name",
          "email",
          "phone",
          "status",
        ],
        include: [
          {
            model: Role,
            through: { attributes: [] },
            attributes: ["id", "name"],
          },
          {
            model: EmployeeProfile,
            as: "employeeProfile",
            required: false,
          },
        ],
      },
    ],
  });

  if (!application) {
    const error = new Error("Application not found");
    error.statusCode = 404;
    throw error;
  }

  // Verify ownership / authorization
  const hasPerm = await authorizationService.hasCompanyPermission(
    user,
    application.Job?.Company?.id,
    "employees.manage"
  );

  if (!hasPerm) {
    const error = new Error(
      "You do not have permission to hire this applicant"
    );
    error.statusCode = 403;
    throw error;
  }


  // Precondition: Only ACCEPTED applications can be converted to employees
  if (application.status !== "ACCEPTED") {
    const error = new Error("Only accepted applicants can be hired.");
    error.statusCode = 400;
    throw error;
  }

  const applicantUser = application.applicant;
  if (!applicantUser) {
    const error = new Error("Applicant user not found");
    error.statusCode = 404;
    throw error;
  }

  // Execute conversion inside a managed transaction
  const conversionResult = await sequelize.transaction(async (t) => {
    const companyId = application.Job.Company.id;
    const existingEmployment = await employmentService.getActiveEmployment(
      applicantUser.id,
      companyId,
      { transaction: t }
    );

    // Repeated hire requests are intentionally read-only: employment changes belong
    // to a dedicated transfer/update workflow, not to hiring idempotency.
    if (existingEmployment) {
      return { profile: applicantUser.employeeProfile, employmentRecord: existingEmployment, isAlreadyHired: true };
    }

    const { department, position } = await employmentService.validateOrganizationAssignments(
      companyId,
      hiringData.departmentId,
      hiringData.positionId,
      t
    );
    const departmentId = hiringData.departmentId || position?.department_id || null;
    const legacyDepartment = department?.name || hiringData.department || null;

    // 1. Ensure EMPLOYEE role exists
    let employeeRole = await Role.findOne({
      where: { name: "EMPLOYEE" },
      transaction: t,
    });

    if (!employeeRole) {
      employeeRole = await Role.create(
        {
          name: "EMPLOYEE",
          description: "Internal Employee",
        },
        { transaction: t }
      );
    }

    // 2. Add EMPLOYEE role safely to existing user (preserves JOB_SEEKER and all existing roles)
    await applicantUser.addRole(employeeRole, { transaction: t });

    // 3. Find or create EmployeeProfile
    let profile = await EmployeeProfile.findOne({
      where: { user_id: applicantUser.id },
      transaction: t,
    });

    if (!profile) {
      profile = await EmployeeProfile.create(
        {
          user_id: applicantUser.id,
          department: legacyDepartment,
          joined_date: new Date(),
        },
        { transaction: t }
      );
    } else if (legacyDepartment && !profile.department) {
        await profile.update(
          { department: legacyDepartment },
          { transaction: t }
        );
    }

    // 4. Create the authoritative company employment record.
    const employmentRecord = await employmentService.createEmployment(
      {
        user_id: applicantUser.id,
        company_id: companyId,
        department_id: departmentId,
        position_id: hiringData.positionId || null,
        employment_type: hiringData.employmentType || application.Job.employment_type,
        start_date: hiringData.startDate || undefined,
        status: "ACTIVE",
      },
      { transaction: t }
    );

    await notificationService.notifyUser({
        userId: applicantUser.id,
        type: NOTIFICATION_TYPES.CANDIDATE_HIRED,
        title: "Employment Confirmed",
        message: `You have been hired by ${application.Job?.Company?.name || "the company"} for ${application.Job?.title || "the position"}!`,
        link: "/employee/dashboard",
        metadata: {
          application_id: application.id,
          company_id: application.Job?.Company?.id,
          job_id: application.Job?.id,
        },
        transaction: t,
        deduplicationKey: `hired_${application.id}`,
    });

    return { profile, employmentRecord, isAlreadyHired: false };
  });

  // Asynchronous non-blocking candidate hiring confirmation email
  emailService
    .sendTemplateEmail("candidateHired", applicantUser.email, {
      candidateName: `${applicantUser.first_name || ""} ${applicantUser.last_name || ""}`.trim() || "New Team Member",
      companyName: application.Job?.Company?.name || "the company",
      positionTitle: application.Job?.title || "Employee",
      departmentName: hiringData.department || null,
      startDate: hiringData.startDate || null,
    })
    .catch((err) => console.error("Hiring email delivery failed:", err.message));

  // Fetch complete employee representation with refreshed roles & profile
  const refreshedUser = await User.findByPk(applicantUser.id, {
    include: [
      {
        model: Role,
        through: { attributes: [] },
        attributes: ["id", "name"],
      },
      {
        model: EmployeeProfile,
        as: "employeeProfile",
      },
    ],
    attributes: { exclude: ["password_hash"] },
  });

  const employmentRecord = await EmploymentRecord.findByPk(conversionResult.employmentRecord.id, {
    include: [
      { model: Company, as: "company", attributes: ["id", "name"] },
      { model: Department, as: "department", attributes: ["id", "name"] },
      { model: Position, as: "position", attributes: ["id", "title", "department_id"] },
    ],
  });

  return {
    is_already_hired: conversionResult.isAlreadyHired,
    employee: refreshedUser,
    employmentRecord,
    application: {
      id: application.id,
      job_id: application.job_id,
      user_id: application.user_id,
      status: application.status,
      is_hired: true,
    },
  };
};

const getAllApplications = async (user, query = {}) => {
  const isAdmin = authorizationService.isAdmin(user);
  let jobFilter = {};

  if (!isAdmin) {
    // 1. Owned companies
    const ownedCompanies = await Company.findAll({
      where: { owner_id: user.id },
      attributes: ["id"],
    });
    const ownedCompanyIds = ownedCompanies.map((c) => c.id);

    // 2. Assigned companies via CompanyUserRole with applicants.view permission
    const assignedRoles = await CompanyUserRole.findAll({
      where: { user_id: user.id },
      include: [
        {
          model: Role,
          as: "role",
          required: true,
          include: [
            {
              model: Permission,
              as: "permissions",
              where: { name: "applicants.view" },
              required: true,
              through: { attributes: [] },
            },
          ],
        },
      ],
      attributes: ["company_id"],
    });
    const assignedCompanyIds = assignedRoles.map((r) => r.company_id);

    const authorizedCompanyIds = Array.from(
      new Set([...ownedCompanyIds, ...assignedCompanyIds].filter(Boolean))
    );

    if (authorizedCompanyIds.length === 0) {
      return [];
    }

    jobFilter = { company_id: { [Op.in]: authorizedCompanyIds } };
  }

  if (query.job_id && query.job_id !== "ALL") {
    jobFilter.id = query.job_id;
  }

  const applicationWhere = {};
  if (query.status && query.status !== "ALL") {
    applicationWhere.status = query.status;
  }

  const applications = await Application.findAll({
    where: applicationWhere,
    order: [["created_at", "DESC"]],
    include: [
      {
        model: Job,
        where: jobFilter,
        attributes: ["id", "title", "location", "employment_type", "status", "company_id"],
        include: [
          {
            model: Company,
            attributes: ["id", "name", "logo_url"],
          },
        ],
      },
      {
        model: User,
        as: "applicant",
        attributes: ["id", "first_name", "last_name", "email", "phone", "avatar_url"],
      },
    ],
  });

  return applications;
};

/**
 * Verify authorization for inspecting an application's CV.
 * Enforces:
 * 1. Candidate owner can access their own CV.
 * 2. Assigned company recruiters/employers with applicants.view can access CV.
 * 3. Super Admins CANNOT access routinely; requires mandatory x-moderation-reason and logs an audit trail.
 */
const verifyApplicationCVAccess = async (applicationId, user, req) => {
  const application = await Application.findByPk(applicationId, {
    include: [
      {
        model: Job,
        attributes: ["id", "company_id", "title"],
        include: [{ model: Company, attributes: ["id", "name"] }],
      },
    ],
  });

  if (!application) {
    const error = new Error("Application not found");
    error.statusCode = 404;
    throw error;
  }

  // Authorization check
  const isCandidateOwner = application.user_id === user.id;
  const isSuperAdmin = authorizationService.isAdmin(user);

  let hasRecruiterPerm = false;
  if (!isCandidateOwner && !isSuperAdmin && application.Job?.company_id) {
    hasRecruiterPerm = await authorizationService.hasCompanyPermission(
      user,
      application.Job.company_id,
      "applicants.view"
    );
  }

  if (isSuperAdmin && !isCandidateOwner) {
    // Requirement 3: Super Admin exceptional moderation access requires documented reason
    const moderationReason =
      req.headers["x-moderation-reason"] ||
      req.query?.moderation_reason ||
      req.body?.moderation_reason;

    if (!moderationReason || String(moderationReason).trim().length < 5) {
      const error = new Error(
        "Super Admin exceptional candidate CV inspection requires a mandatory justification reason via x-moderation-reason header or query."
      );
      error.statusCode = 403;
      throw error;
    }

    auditService.recordAuditEvent({
      companyId: application.Job?.company_id || null,
      actorUserId: user.id,
      action: "SUPER_ADMIN_CV_INSPECTED",
      entityType: "Application",
      entityId: application.id,
      description: `Super Admin inspected candidate CV for application ${application.id}. Justification: ${moderationReason}`,
      metadata: {
        applicationId: application.id,
        candidateId: application.user_id,
        moderationReason: String(moderationReason).trim(),
      },
      req,
    });
  } else if (!isCandidateOwner && !hasRecruiterPerm) {
    const error = new Error("You do not have permission to access this candidate CV");
    error.statusCode = 403;
    throw error;
  }

  return application;
};

/**
 * Generate a short-lived (60s), single-use download ticket for an application CV.
 */
const generateApplicationCVTicket = async (applicationId, user, req) => {
  const application = await verifyApplicationCVAccess(applicationId, user, req);
  const { generateDownloadTicket } = require("../utils/downloadTicket");
  const ticket = generateDownloadTicket({
    userId: user.id,
    resourceType: "application_cv",
    resourceId: application.id,
    expiresInSeconds: 60,
  });
  return ticket;
};

/**
 * Securely stream or generate signed download URL for an application CV.
 */
const getApplicationCV = async (applicationId, user, req, res) => {
  let application;
  if (req.authenticatedViaTicket) {
    application = await Application.findByPk(applicationId, {
      include: [
        {
          model: Job,
          attributes: ["id", "company_id", "title"],
          include: [{ model: Company, attributes: ["id", "name"] }],
        },
      ],
    });
    if (!application) {
      const error = new Error("Application not found");
      error.statusCode = 404;
      throw error;
    }
  } else {
    application = await verifyApplicationCVAccess(applicationId, user, req);
  }

  // Resolve CV file URL
  let targetUrl = application.cv_url;
  if (!targetUrl) {
    const profile = await UserProfile.findOne({ where: { user_id: application.user_id } });
    targetUrl = profile?.resume_url;
  }

  if (!targetUrl) {
    const error = new Error("No CV attached to this application");
    error.statusCode = 404;
    throw error;
  }

  // If Cloudinary URL, generate a time-limited signed authenticated download URL
  if (targetUrl.includes("cloudinary.com") || targetUrl.includes("sakol-universe/resumes")) {
    const match = targetUrl.match(/sakol-universe\/resumes\/[^/?#]+/);
    const publicId = match ? match[0] : "sakol-universe/resumes/resume";

    const signedUrl = cloudinary.utils.private_download_url(
      publicId,
      "pdf",
      {
        resource_type: "raw",
        type: "authenticated",
        expires_at: Math.floor(Date.now() / 1000) + 900, // 15 minutes TTL
      }
    );

    return res.redirect(signedUrl);
  }

  // If external non-Cloudinary URL, redirect safely
  return res.redirect(targetUrl);
};

module.exports = {
  applyForJob,
  getMyApplications,
  getJobApplications,
  getAllApplications,
  updateApplicationStatus,
  withdrawApplication,
  getApplicantDetails,
  hireApplicant,
  getApplicationCV,
  generateApplicationCVTicket,
};
