const { renderEmailLayout, escapeHtml } = require("./layout");

// CLIENT_URL may list several origins; links use the first
const CLIENT_BASE = (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim().replace(/\/$/, "");

const templates = {
  passwordReset: ({ name, token }) => {
    const recipientName = name || "Member";
    const subject = "Reset your Nectar Hub password";
    // The token sits after # so browsers never send it to servers or other sites
    const actionUrl = `${CLIENT_BASE}/reset-password#token=${token}`;

    const html = renderEmailLayout({
      title: "Reset your password",
      recipientName,
      introText: "Use the button below to choose a new password. The link works once and expires in 1 hour. If you did not ask for this, you can ignore this email.",
      actionUrl,
      actionText: "Choose a New Password",
    });

    const text = `Hello ${recipientName},\n\nChoose a new password here (the link works once and expires in 1 hour):\n${actionUrl}\n\nIf you did not ask for this, you can ignore this email.\n\n— Nectar Hub`;

    return { subject, html, text };
  },

  contactMessage: ({ name, email, subject: topic, message }) => {
    const subject = `Contact form: ${topic}`;

    const html = renderEmailLayout({
      title: topic,
      recipientName: "team",
      introText: `<strong>${escapeHtml(name)}</strong> (${escapeHtml(email)}) sent a message through the contact form. Reply to this email to answer them.`,
      detailsHtml: `<div style="background-color: #f5f2ef; border-radius: 6px; padding: 16px; font-size: 14px; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(message)}</div>`,
    });

    const text = `From: ${name} <${email}>\nSubject: ${topic}\n\n${message}`;

    return { subject, html, text };
  },

  /**
   * 1. Registration Welcome Email
   */
  welcome: (data) => {
    const name = data.name || "Member";
    const subject = "Welcome to Nectar Hub!";
    const introText = "Welcome to Nectar Hub! Your account has been registered successfully. Find your next job, or register your company and start hiring.";
    const actionUrl = `${CLIENT_BASE}/login`;
    const actionText = "Sign In to Your Account";

    const html = renderEmailLayout({
      title: "Welcome to Nectar Hub",
      recipientName: name,
      introText,
      actionUrl,
      actionText,
    });

    const text = `Hello ${name},\n\nWelcome to Nectar Hub! Your account has been registered successfully.\n\nSign in at: ${actionUrl}\n\n— Nectar Hub`;

    return { subject, html, text };
  },

  /**
   * 2. Application Submitted (Candidate Confirmation)
   */
  applicationSubmitted: (data) => {
    const candidateName = data.candidateName || "Candidate";
    const jobTitle = data.jobTitle || "the position";
    const companyName = data.companyName || "the employer";
    const subject = `Application Received: ${jobTitle} at ${companyName}`;
    const introText = `Your application for <strong>${escapeHtml(jobTitle)}</strong> at <strong>${escapeHtml(companyName)}</strong> has been successfully received. The recruiting team will review your qualifications and reach out with updates.`;
    const actionUrl = `${CLIENT_BASE}/job-seeker/applications`;
    const actionText = "Track Your Application";

    const html = renderEmailLayout({
      title: "Application Received",
      recipientName: candidateName,
      introText,
      actionUrl,
      actionText,
    });

    const text = `Hello ${candidateName},\n\nYour application for "${jobTitle}" at ${companyName} has been received.\n\nTrack your application at: ${actionUrl}\n\n— Nectar Hub`;

    return { subject, html, text };
  },

  /**
   * 3. Application Status Changed
   */
  applicationStatusChanged: (data) => {
    const candidateName = data.candidateName || "Candidate";
    const jobTitle = data.jobTitle || "the position";
    const status = data.status || "UPDATED";
    const companyName = data.companyName || "the company";
    const subject = `Application Update: ${jobTitle} (${status})`;

    let messageDesc = `Your application status for <strong>${escapeHtml(jobTitle)}</strong> at <strong>${escapeHtml(companyName)}</strong> is now: <strong>${escapeHtml(status)}</strong>.`;
    if (status === "REVIEWING") {
      messageDesc = `Your application for <strong>${escapeHtml(jobTitle)}</strong> at <strong>${escapeHtml(companyName)}</strong> is currently under active review by the hiring team.`;
    } else if (status === "ACCEPTED") {
      messageDesc = `Congratulations! Your application for <strong>${escapeHtml(jobTitle)}</strong> at <strong>${escapeHtml(companyName)}</strong> has been accepted.`;
    } else if (status === "REJECTED") {
      messageDesc = `Thank you for taking the time to apply for <strong>${escapeHtml(jobTitle)}</strong> at <strong>${escapeHtml(companyName)}</strong>. Although you were not selected for this position, we encourage you to explore other opportunities.`;
    }

    const actionUrl = `${CLIENT_BASE}/job-seeker/applications`;
    const actionText = "View Application Details";

    const html = renderEmailLayout({
      title: "Application Status Update",
      recipientName: candidateName,
      introText: messageDesc,
      actionUrl,
      actionText,
    });

    const text = `Hello ${candidateName},\n\nYour application for "${jobTitle}" at ${companyName} has been updated to ${status}.\n\nView details at: ${actionUrl}\n\n— Nectar Hub`;

    return { subject, html, text };
  },

  /**
   * 4. Interview Scheduled
   */
  interviewScheduled: (data) => {
    const candidateName = data.candidateName || "Candidate";
    const jobTitle = data.jobTitle || "the position";
    const companyName = data.companyName || "the company";
    const scheduledAt = data.scheduledAt ? new Date(data.scheduledAt).toLocaleString("en-US", { dateStyle: "full", timeStyle: "short" }) : "Scheduled time";
    const interviewType = data.type || "Interview";
    const location = data.location || "Online / To be shared";
    const subject = `Interview Scheduled: ${jobTitle} at ${companyName}`;

    const detailsHtml = `
      <div style="background-color: #f5f2ef; border-radius: 6px; padding: 16px; margin: 16px 0; font-size: 14px;">
        <p style="margin: 0 0 8px 0;"><strong>Position:</strong> ${escapeHtml(jobTitle)}</p>
        <p style="margin: 0 0 8px 0;"><strong>Company:</strong> ${escapeHtml(companyName)}</p>
        <p style="margin: 0 0 8px 0;"><strong>Date & Time:</strong> ${escapeHtml(scheduledAt)}</p>
        <p style="margin: 0 0 8px 0;"><strong>Format:</strong> ${escapeHtml(interviewType)}</p>
        <p style="margin: 0;"><strong>Location/Link:</strong> ${escapeHtml(location)}</p>
      </div>
    `;

    const actionUrl = `${CLIENT_BASE}/job-seeker/interviews`;
    const actionText = "View Interview Details";

    const html = renderEmailLayout({
      title: "Interview Scheduled",
      recipientName: candidateName,
      introText: `An interview has been scheduled for your application for <strong>${escapeHtml(jobTitle)}</strong> with <strong>${escapeHtml(companyName)}</strong>.`,
      detailsHtml,
      actionUrl,
      actionText,
    });

    const text = `Hello ${candidateName},\n\nAn interview has been scheduled for "${jobTitle}" at ${companyName} on ${scheduledAt}.\nLocation/Format: ${location}\n\nView details: ${actionUrl}\n\n— Nectar Hub`;

    return { subject, html, text };
  },

  /**
   * 5. Interview Rescheduled
   */
  interviewRescheduled: (data) => {
    const candidateName = data.candidateName || "Candidate";
    const jobTitle = data.jobTitle || "the position";
    const companyName = data.companyName || "the company";
    const scheduledAt = data.scheduledAt ? new Date(data.scheduledAt).toLocaleString("en-US", { dateStyle: "full", timeStyle: "short" }) : "Updated time";
    const subject = `Interview Rescheduled: ${jobTitle} at ${companyName}`;

    const detailsHtml = `
      <div style="background-color: #f5f2ef; border-radius: 6px; padding: 16px; margin: 16px 0; font-size: 14px;">
        <p style="margin: 0 0 8px 0;"><strong>Position:</strong> ${escapeHtml(jobTitle)}</p>
        <p style="margin: 0 0 8px 0;"><strong>Company:</strong> ${escapeHtml(companyName)}</p>
        <p style="margin: 0;"><strong>New Date & Time:</strong> ${escapeHtml(scheduledAt)}</p>
      </div>
    `;

    const actionUrl = `${CLIENT_BASE}/job-seeker/interviews`;
    const actionText = "View Updated Interview";

    const html = renderEmailLayout({
      title: "Interview Rescheduled",
      recipientName: candidateName,
      introText: `Your interview for <strong>${escapeHtml(jobTitle)}</strong> has been rescheduled to a new time.`,
      detailsHtml,
      actionUrl,
      actionText,
    });

    const text = `Hello ${candidateName},\n\nYour interview for "${jobTitle}" at ${companyName} has been rescheduled to ${scheduledAt}.\n\nView details: ${actionUrl}\n\n— Nectar Hub`;

    return { subject, html, text };
  },

  /**
   * 6. Interview Cancelled
   */
  interviewCancelled: (data) => {
    const candidateName = data.candidateName || "Candidate";
    const jobTitle = data.jobTitle || "the position";
    const companyName = data.companyName || "the company";
    const subject = `Interview Cancelled: ${jobTitle} at ${companyName}`;

    const actionUrl = `${CLIENT_BASE}/job-seeker/interviews`;
    const actionText = "View Interview Center";

    const html = renderEmailLayout({
      title: "Interview Cancelled",
      recipientName: candidateName,
      introText: `Your scheduled interview for <strong>${escapeHtml(jobTitle)}</strong> at <strong>${escapeHtml(companyName)}</strong> has been cancelled. If this is unexpected, please contact the recruiter.`,
      actionUrl,
      actionText,
    });

    const text = `Hello ${candidateName},\n\nYour scheduled interview for "${jobTitle}" at ${companyName} has been cancelled.\n\n— Nectar Hub`;

    return { subject, html, text };
  },

  /**
   * 7. Candidate Hired
   */
  candidateHired: (data) => {
    const candidateName = data.candidateName || "New Team Member";
    const companyName = data.companyName || "the company";
    const positionTitle = data.positionTitle || "the position";
    const subject = `Congratulations! You have been hired by ${companyName}`;

    const detailsHtml = `
      <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 6px; padding: 16px; margin: 16px 0; font-size: 14px; color: #065f46;">
        <p style="margin: 0 0 8px 0;"><strong>Company:</strong> ${escapeHtml(companyName)}</p>
        <p style="margin: 0;"><strong>Role:</strong> ${escapeHtml(positionTitle)}</p>
      </div>
    `;

    const actionUrl = `${CLIENT_BASE}/job-seeker/applications`;
    const actionText = "View Your Application";

    const html = renderEmailLayout({
      title: "Welcome to the Team!",
      recipientName: candidateName,
      introText: `Congratulations! We are thrilled to confirm that you have officially been hired by <strong>${escapeHtml(companyName)}</strong>. The company will contact you about next steps.`,
      detailsHtml,
      actionUrl,
      actionText,
    });

    const text = `Hello ${candidateName},\n\nCongratulations! You have officially been hired by ${companyName} as ${positionTitle}!\n\nView your application: ${actionUrl}\n\n— Nectar Hub`;

    return { subject, html, text };
  },

  /**
   * 8. Application Message Notification
   */
  applicationMessage: (data) => {
    const recipientName = data.recipientName || "Member";
    const senderName = data.senderName || "Sender";
    const jobTitle = data.jobTitle || "the position";
    const messagePreview = data.preview || "";
    const subject = `New message from ${senderName} regarding ${jobTitle}`;
    const introText = `You have received a new message from <strong>${escapeHtml(senderName)}</strong> regarding the application for <strong>${escapeHtml(jobTitle)}</strong>:`;

    const detailsHtml = `
      <div style="background-color: #faf8f6; border: 1px solid #e9e4df; border-radius: 6px; padding: 16px; margin: 16px 0; font-size: 14px; color: #2a2522;">
        <p style="margin: 0; font-style: italic;">"${escapeHtml(messagePreview)}"</p>
      </div>
    `;

    const actionUrl = data.actionUrl || `${CLIENT_BASE}/employer/applicants`;
    const actionText = "Reply to Message";

    const html = renderEmailLayout({
      title: "New Application Message",
      recipientName,
      introText,
      detailsHtml,
      actionUrl,
      actionText,
    });

    const text = `Hello ${recipientName},\n\nYou have received a message from ${senderName} regarding "${jobTitle}":\n\n"${messagePreview}"\n\nReply at: ${actionUrl}\n\n— Nectar Hub`;

    return { subject, html, text };
  },

  /**
   * 9. Company Registration Status Update
   */
  companyStatusChanged: (data) => {
    const recipientName = data.recipientName || "Company Admin";
    const companyName = data.companyName || "Your Company";
    const status = data.status || "PENDING";
    const reason = data.reason || null;
    const subject = `Company Verification Update: ${companyName} (${status})`;

    let introText = `Your company verification status for <strong>${escapeHtml(companyName)}</strong> has been updated to: <strong>${escapeHtml(status)}</strong>.`;
    if (status === "ACTIVE") {
      introText = `Congratulations! <strong>${escapeHtml(companyName)}</strong> has been officially approved. You can now access full recruitment management and post vacancies on Nectar Hub.`;
    } else if (status === "REJECTED") {
      introText = `Your registration application for <strong>${escapeHtml(companyName)}</strong> requires revisions before approval.`;
    } else if (status === "SUSPENDED") {
      introText = `Your company account for <strong>${escapeHtml(companyName)}</strong> has been suspended by Super Admin.`;
    }

    const detailsHtml = reason ? `
      <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 16px; margin: 16px 0; font-size: 14px; color: #991b1b;">
        <p style="margin: 0 0 6px 0;"><strong>Reason / Guidance:</strong></p>
        <p style="margin: 0;">"${escapeHtml(reason)}"</p>
      </div>
    ` : "";

    const actionUrl = `${CLIENT_BASE}/employer/company`;
    const actionText = status === "ACTIVE" ? "Open Employer Portal" : "Review Registration Details";

    const html = renderEmailLayout({
      title: "Company Verification Update",
      recipientName,
      introText,
      detailsHtml,
      actionUrl,
      actionText,
    });

    const text = `Hello ${recipientName},\n\nYour company "${companyName}" status is now ${status}.${reason ? `\nReason: "${reason}"` : ""}\n\nView details: ${actionUrl}\n\n— Nectar Hub`;

    return { subject, html, text };
  },
};

module.exports = templates;
