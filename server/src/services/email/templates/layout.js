/**
 * Escape HTML to prevent injection in email templates
 */
function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Base responsive HTML email layout for Nectar Hub
 */
function renderEmailLayout({
  title,
  recipientName = "Valued Member",
  introText,
  detailsHtml = "",
  actionUrl = null,
  actionText = "Open in Nectar Hub",
  footerText = "This is an automated transactional notification from Nectar Hub.",
}) {
  const safeName = escapeHtml(recipientName);
  const safeTitle = escapeHtml(title);
  const safeIntro = introText ? `<p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #45403b;">${introText}</p>` : "";

  const actionBlock = actionUrl
    ? `
    <div style="margin: 28px 0; text-align: center;">
      <a href="${escapeHtml(actionUrl)}" style="background-color: #f58651; color: #171412; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-size: 14px; font-weight: 600; display: inline-block; letter-spacing: 0.2px;">
        ${escapeHtml(actionText)}
      </a>
    </div>
    `
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #faf8f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #171412;">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #faf8f6; padding: 32px 16px;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 580px; background-color: #ffffff; border-radius: 8px; border: 1px solid #e9e4df; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
          <!-- Header Bar -->
          <tr>
            <td style="background-color: #171412; border-top: 4px solid #f58651; padding: 24px 32px; text-align: left;">
              <span style="font-size: 20px; font-weight: 700; color: #ffffff; letter-spacing: -0.5px;">Nectar Hub</span>
              <span style="display: block; font-size: 12px; color: #a39b93; margin-top: 4px;">Find the job. Find the person.</span>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 32px 32px 24px 32px;">
              <h1 style="margin: 0 0 16px 0; font-size: 18px; font-weight: 600; color: #171412;">${safeTitle}</h1>
              <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #45403b;">Hello ${safeName},</p>
              ${safeIntro}
              ${detailsHtml}
              ${actionBlock}
            </td>
          </tr>

          <!-- Footer Divider & Content -->
          <tr>
            <td style="padding: 20px 32px 24px 32px; background-color: #faf8f6; border-top: 1px solid #f5f2ef; text-align: center;">
              <p style="margin: 0; font-size: 12px; color: #6f6861; line-height: 1.5;">${escapeHtml(footerText)}</p>
              <p style="margin: 6px 0 0 0; font-size: 11px; color: #a39b93;">© ${new Date().getFullYear()} Nectar Hub. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

module.exports = {
  renderEmailLayout,
  escapeHtml,
};
