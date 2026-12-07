const { Application, Message, User, Job, Company } = require("../models");
const emailService = require("../services/email.service");
const authorizationService = require("../services/authorization.service");
const auditService = require("../services/audit.service");

/**
 * Get all messages for a specific application
 */
const getApplicationMessages = async (req, res, next) => {
  try {
    const applicationId = req.params.applicationId || req.query.application_id || req.query.applicationId || req.query.appId;
    const currentUserId = req.user.id;

    const application = await Application.findByPk(applicationId, {
      include: [
        {
          model: Job,
          include: [{ model: Company, attributes: ["id", "name", "owner_id", "logo_url"] }],
        },
        {
          model: User,
          as: "applicant",
          attributes: ["id", "first_name", "last_name", "email", "avatar_url"],
        },
      ],
    });

    if (!application) {
      return res.status(404).json({ success: false, message: "Application not found" });
    }

    const isApplicant = application.user_id === currentUserId;
    const isOwner = application.Job?.Company?.owner_id === currentUserId;
    const hasCompanyPerm = await authorizationService.hasCompanyPermission(
      req.user,
      application.Job?.company_id,
      "applicants.view"
    ).catch(() => false);
    const isAdmin = authorizationService.isAdmin(req.user);

    // Super Admin exceptional moderation check
    if (isAdmin && !isApplicant && !isOwner && !hasCompanyPerm) {
      const moderationReason = req.headers["x-moderation-reason"] || req.query.moderation_reason;
      if (!moderationReason) {
        return res.status(403).json({
          success: false,
          message: "Super Admin exceptional message inspection requires a mandatory justification reason via x-moderation-reason header or query.",
        });
      }
      auditService.recordAuditEvent({
        companyId: application.Job?.company_id,
        actorUserId: currentUserId,
        action: "SUPER_ADMIN_CONVERSATION_INSPECTED",
        entityType: "Application",
        entityId: applicationId,
        description: `Super Admin inspected private application conversation #${applicationId}. Reason: ${moderationReason}`,
        metadata: { reason: moderationReason },
        req,
      });
    } else if (!isApplicant && !isOwner && !hasCompanyPerm) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to view messages for this application.",
      });
    }

    const messages = await Message.findAll({
      where: { application_id: applicationId },
      order: [["created_at", "ASC"]],
      include: [
        {
          model: User,
          as: "sender",
          attributes: ["id", "first_name", "last_name", "email", "avatar_url"],
        },
      ],
    });

    // Mark unread messages sent to current user as read
    await Message.update(
      { read_at: new Date() },
      {
        where: {
          application_id: applicationId,
          recipient_id: currentUserId,
          read_at: null,
        },
      }
    );

    res.json({
      success: true,
      data: {
        application: {
          id: application.id,
          status: application.status,
          job: {
            id: application.Job?.id,
            title: application.Job?.title,
            company: application.Job?.Company,
          },
          applicant: application.applicant,
        },
        messages,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Send a message within an application conversation
 */
const sendMessage = async (req, res, next) => {
  try {
    const applicationId = req.params.applicationId || req.body.application_id || req.body.applicationId;
    const content = req.body.content || req.body.message || req.body.body;
    const senderId = req.user.id;

    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: "Message content cannot be empty" });
    }

    const application = await Application.findByPk(applicationId, {
      include: [
        {
          model: Job,
          include: [{ model: Company, attributes: ["id", "name", "owner_id"] }],
        },
        {
          model: User,
          as: "applicant",
          attributes: ["id", "first_name", "last_name", "email"],
        },
      ],
    });

    if (!application) {
      return res.status(404).json({ success: false, message: "Application not found" });
    }

    const isApplicant = application.user_id === senderId;
    const isOwner = application.Job?.Company?.owner_id === senderId;
    const hasCompanyPerm = await authorizationService.hasCompanyPermission(
      req.user,
      application.Job?.company_id,
      "applicants.view"
    ).catch(() => false);

    if (!isApplicant && !isOwner && !hasCompanyPerm) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to send messages for this application.",
      });
    }

    // Determine recipient
    let recipientId;
    let recipientEmail;
    let recipientName;

    if (isApplicant) {
      recipientId = application.Job.Company.owner_id;
      const ownerUser = await User.findByPk(recipientId);
      recipientEmail = ownerUser?.email;
      recipientName = ownerUser ? `${ownerUser.first_name || ""} ${ownerUser.last_name || ""}`.trim() || "Hiring Team" : "Hiring Team";
    } else {
      recipientId = application.user_id;
      recipientEmail = application.applicant?.email;
      recipientName = `${application.applicant?.first_name || ""} ${application.applicant?.last_name || ""}`.trim() || "Candidate";
    }

    const message = await Message.create({
      application_id: applicationId,
      sender_id: senderId,
      recipient_id: recipientId,
      content: content.trim(),
    });

    const fullMessage = await Message.findByPk(message.id, {
      include: [
        {
          model: User,
          as: "sender",
          attributes: ["id", "first_name", "last_name", "email", "avatar_url"],
        },
      ],
    });

    // Asynchronously dispatch email notification
    if (recipientEmail) {
      const senderName = `${req.user.first_name || ""} ${req.user.last_name || ""}`.trim() || "A team member";
      emailService
        .sendTemplateEmail("applicationMessage", recipientEmail, {
          recipientName,
          senderName,
          jobTitle: application.Job?.title,
          preview: content.trim().substring(0, 150) + (content.length > 150 ? "..." : ""),
          actionUrl: isApplicant
            ? `${process.env.CLIENT_URL || "http://localhost:5173"}/employer/applicants/${application.id}`
            : `${process.env.CLIENT_URL || "http://localhost:5173"}/job-seeker/applications`,
        })
        .catch((err) => console.error("Message email notification delivery note:", err.message));
    }

    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: fullMessage,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all conversations for current user (Employer perspective or Candidate perspective)
 */
const getMyConversations = async (req, res, next) => {
  try {
    const currentUserId = req.user.id;
    const userRoles = (req.user.Roles || []).map((r) => r.name);
    const isEmployer = userRoles.includes("EMPLOYER") || userRoles.includes("ADMIN");

    // Fetch user's owned company IDs
    const myCompanies = await Company.findAll({
      where: { owner_id: currentUserId },
      attributes: ["id"],
    });
    const companyIds = myCompanies.map((c) => c.id);

    let whereApplication = {};
    if (isEmployer && companyIds.length > 0) {
      // Find applications for jobs belonging to employer's companies
      const employerJobs = await Job.findAll({
        where: { company_id: companyIds },
        attributes: ["id"],
      });
      const jobIds = employerJobs.map((j) => j.id);
      whereApplication = { job_id: jobIds };
    } else {
      whereApplication = { user_id: currentUserId };
    }

    const applicationsWithMessages = await Application.findAll({
      where: whereApplication,
      include: [
        {
          model: Job,
          attributes: ["id", "title"],
          include: [{ model: Company, attributes: ["id", "name", "logo_url"] }],
        },
        {
          model: User,
          as: "applicant",
          attributes: ["id", "first_name", "last_name", "email", "avatar_url"],
        },
        {
          model: Message,
          as: "messages",
          limit: 1,
          order: [["created_at", "DESC"]],
          include: [
            {
              model: User,
              as: "sender",
              attributes: ["id", "first_name", "last_name"],
            },
          ],
        },
      ],
      order: [["updated_at", "DESC"]],
    });

    const conversations = applicationsWithMessages.map((app) => {
      const latestMessage = app.messages?.[0] || null;
      const cName = `${app.applicant?.first_name || ""} ${app.applicant?.last_name || ""}`.trim() || app.applicant?.email;
      return {
        application_id: app.id,
        applicationId: app.id,
        status: app.status,
        job_id: app.Job?.id,
        job_title: app.Job?.title,
        jobTitle: app.Job?.title,
        company_id: app.Job?.Company?.id,
        companyName: app.Job?.Company?.name,
        companyLogo: app.Job?.Company?.logo_url,
        candidate_id: app.applicant?.id,
        candidate_name: cName,
        candidateName: cName,
        candidate_avatar: app.applicant?.avatar_url,
        candidateAvatar: app.applicant?.avatar_url,
        candidate_email: app.applicant?.email,
        candidateEmail: app.applicant?.email,
        last_message: latestMessage?.content || "",
        last_message_at: latestMessage?.createdAt || app.updatedAt,
        last_sender_id: latestMessage?.sender_id || "",
        total_messages: app.messages?.length || 0,
        latestMessage: latestMessage
          ? {
              content: latestMessage.content,
              createdAt: latestMessage.createdAt,
              senderName: `${latestMessage.sender?.first_name || ""} ${latestMessage.sender?.last_name || ""}`.trim(),
              isMine: latestMessage.sender_id === currentUserId,
            }
          : null,
      };
    });

    res.json({
      success: true,
      data: {
        conversations,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getApplicationMessages,
  sendMessage,
  getMyConversations,
};
