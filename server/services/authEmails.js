import { isSmtpConfigured, sendMailStrictly } from './mailer.js';

function escapeHtml(val) {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderFinaxisLayout({ preheader, heading, bodyHtml, footerExtra = '' }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background:#F3EFE6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#141A17;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 16px;background:#F3EFE6;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid rgba(15,51,37,0.14);box-shadow:0 8px 24px rgba(9,30,22,0.08);">
          <tr>
            <td style="background:#091E16;padding:24px 28px;border-bottom:3px solid #C5A253;">
              <div style="font-size:19px;font-weight:800;letter-spacing:0.1em;color:#F9F7F2;">FINAXIS</div>
              <div style="font-size:11px;letter-spacing:0.14em;color:#DFC484;margin-top:4px;text-transform:uppercase;">Finance &amp; Business Advisory</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;background:#F9F7F2;">
              <h1 style="margin:0 0 14px;font-size:21px;font-weight:600;color:#091E16;line-height:1.3;">${escapeHtml(heading)}</h1>
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background:#FFFFFF;border-top:1px solid rgba(15,51,37,0.1);font-size:12px;color:#5b6560;line-height:1.55;">
              ${footerExtra ? `<p style="margin:0 0 8px;">${footerExtra}</p>` : ''}
              <p style="margin:0 0 6px;"><strong>Security Notice:</strong> FINAXIS will never ask for your DSC token PIN, banking credentials, or one-time passcode over phone or chat.</p>
              <p style="margin:0;color:#7a857f;">&copy; ${new Date().getFullYear()} FINAXIS &ndash; Finance &amp; Business Advisory. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function deliverStrict({ to, subject, text, html }) {
  if (!isSmtpConfigured()) {
    const err = new Error('Email delivery service is not configured.');
    err.code = 'EMAIL_SERVICE_UNAVAILABLE';
    throw err;
  }
  const result = await sendMailStrictly({ to, subject, text, html });
  if (!result.sent) {
    const err = new Error(result.reason || 'Failed to deliver email.');
    err.code = 'EMAIL_DELIVERY_FAILED';
    throw err;
  }
  return result;
}

export async function sendOtpEmail({ email, otp, type }) {
  const isReset = type === 'forget-password';
  const isVerify = type === 'email-verification';
  const actionLabel = isReset
    ? 'Password Reset Verification'
    : isVerify
    ? 'Email Verification'
    : 'Client Portal Sign-In';

  const subject = `FINAXIS ${actionLabel} Code: ${otp}`;
  const text = [
    `FINAXIS – Finance & Business Advisory`,
    ``,
    `Use this 6-digit verification code for ${actionLabel}: ${otp}`,
    ``,
    `Validity: 5 minutes (maximum 5 verification attempts).`,
    `If you did not initiate this request, you can safely ignore this email.`,
    ``,
    `Security Notice: Never share this verification code or any DSC PIN/password with anyone.`
  ].join('\n');

  const html = renderFinaxisLayout({
    preheader: `Your FINAXIS verification code is ${otp} (valid for 5 minutes).`,
    heading: actionLabel,
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:14.5px;line-height:1.6;color:#27312c;">
        Enter the following 6-digit one-time passcode to complete your <strong>${escapeHtml(actionLabel.toLowerCase())}</strong> on the FINAXIS Client Portal:
      </p>
      <div style="margin:20px 0;padding:18px 20px;background:#FFFFFF;border:1px solid rgba(15,51,37,0.18);border-left:4px solid #C5A253;border-radius:8px;text-align:center;">
        <span style="font-family:'Courier New',monospace;font-size:32px;font-weight:700;letter-spacing:0.28em;color:#0F3325;">${escapeHtml(otp)}</span>
      </div>
      <p style="margin:0 0 10px;font-size:13px;color:#47504b;line-height:1.55;">
        This code expires automatically in <strong>5 minutes</strong> and allows up to <strong>5 verification attempts</strong>.
      </p>
      <p style="margin:0;font-size:13px;color:#47504b;line-height:1.55;">
        If you did not request this code, no action is needed and your account remains protected.
      </p>
    `
  });

  return deliverStrict({ to: email, subject, text, html });
}

export async function sendVerificationLinkEmail({ user, url }) {
  const safeName = user?.name ? `Dear ${user.name},` : 'Hello,';
  const subject = 'Verify Your Email Address – FINAXIS Client Portal';
  const text = `${safeName}\n\nVerify your email address for FINAXIS by opening this link:\n${url}\n\nThis verification link expires in 15 minutes.`;
  const html = renderFinaxisLayout({
    preheader: 'Verify your FINAXIS email address to activate portal access.',
    heading: 'Verify Your Email Address',
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:14.5px;line-height:1.6;color:#27312c;">
        ${escapeHtml(safeName)} please confirm your email address to complete your FINAXIS Client Portal setup.
      </p>
      <div style="margin:22px 0;">
        <a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 24px;background:#0F3325;color:#F9F7F2;text-decoration:none;font-weight:700;font-size:14px;border-radius:6px;border-bottom:2px solid #C5A253;">Verify Email Address</a>
      </div>
      <p style="margin:0;font-size:12.5px;color:#5b6560;line-height:1.5;">
        This link expires in 15 minutes. If the button does not work, copy and paste this URL:<br/>
        <span style="word-break:break-all;color:#0F3325;">${escapeHtml(url)}</span>
      </p>
    `
  });

  return deliverStrict({ to: user.email, subject, text, html });
}

export async function sendWelcomeEmail({ user }) {
  if (!isSmtpConfigured() || !user?.email) return { sent: false };
  const safeName = user?.name || 'Valued Client';
  const subject = 'Welcome to FINAXIS – Finance & Business Advisory';
  const text = `Dear ${safeName},\n\nWelcome to FINAXIS. Your Client Portal account (${user.email}) is now active.\n\nYou can submit tailored compliance and advisory requests, estimate GST and Income Tax, and manage your portal security anytime.\n\nWarm regards,\nFINAXIS Advisory Desk`;
  const html = renderFinaxisLayout({
    preheader: 'Your FINAXIS Client Portal account is ready.',
    heading: `Welcome to FINAXIS, ${safeName}`,
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:14.5px;line-height:1.6;color:#27312c;">
        Thank you for registering with <strong>FINAXIS &ndash; Finance &amp; Business Advisory</strong>. Your Client Portal account (<strong>${escapeHtml(user.email)}</strong>) is ready.
      </p>
      <div style="margin:18px 0;padding:16px 18px;background:#FFFFFF;border:1px solid rgba(15,51,37,0.14);border-radius:8px;">
        <div style="font-size:13px;font-weight:700;color:#0F3325;margin-bottom:8px;">With your FINAXIS Client Portal you can:</div>
        <ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.65;color:#3d4742;">
          <li>Track submitted accounting, GST, ITR, EPFO, ESIC &amp; DSC requests</li>
          <li>Authenticate with password, 6-digit Email OTP, or linked providers</li>
          <li>Manage active sessions and account security controls</li>
        </ul>
      </div>
    `
  });

  return sendMailStrictly({ to: user.email, subject, text, html }).catch(() => ({ sent: false }));
}

export async function sendPasswordResetLinkEmail({ user, url }) {
  const safeName = user?.name ? `Dear ${user.name},` : 'Hello,';
  const subject = 'Password Reset Request – FINAXIS Client Portal';
  const text = `${safeName}\n\nWe received a request to reset your FINAXIS password. Use the link below within 60 minutes:\n${url}\n\nIf you did not request this change, please secure your account immediately.`;
  const html = renderFinaxisLayout({
    preheader: 'Instructions to reset your FINAXIS account password.',
    heading: 'Reset Your Password',
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:14.5px;line-height:1.6;color:#27312c;">
        ${escapeHtml(safeName)} a password reset was requested for your FINAXIS account (<strong>${escapeHtml(user.email)}</strong>).
      </p>
      <div style="margin:22px 0;">
        <a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 24px;background:#0F3325;color:#F9F7F2;text-decoration:none;font-weight:700;font-size:14px;border-radius:6px;border-bottom:2px solid #C5A253;">Set New Password</a>
      </div>
      <p style="margin:0;font-size:12.5px;color:#5b6560;line-height:1.5;">
        This link expires in 60 minutes. If you did not request a password reset, you can safely ignore this message.
      </p>
    `
  });

  return deliverStrict({ to: user.email, subject, text, html });
}

export async function sendPasswordChangedEmail({ user, source = 'password update' }) {
  if (!isSmtpConfigured() || !user?.email) return { sent: false };
  const safeName = user?.name || 'Client';
  const when = new Date().toUTCString();
  const subject = 'FINAXIS Security Alert: Password Changed';
  const text = `Dear ${safeName},\n\nYour FINAXIS Client Portal password was updated via ${source} on ${when}.\n\nActive sessions on other devices have been revoked for your security. If you did not perform this action, contact FINAXIS immediately.`;
  const html = renderFinaxisLayout({
    preheader: 'Confirmation that your FINAXIS password was recently updated.',
    heading: 'Password Changed Successfully',
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:14.5px;line-height:1.6;color:#27312c;">
        Dear <strong>${escapeHtml(safeName)}</strong>, your FINAXIS account password was updated via <strong>${escapeHtml(source)}</strong> on <strong>${escapeHtml(when)}</strong>.
      </p>
      <div style="padding:14px 16px;background:#FFFFFF;border:1px solid rgba(15,51,37,0.14);border-left:4px solid #C5A253;border-radius:6px;font-size:13.5px;line-height:1.55;color:#27312c;">
        Other active sessions have been signed out automatically. If you did not authorise this change, reset your password right away and alert our advisory desk.
      </div>
    `
  });

  return sendMailStrictly({ to: user.email, subject, text, html }).catch(() => ({ sent: false }));
}

export async function sendSecurityNotificationEmail({ user, eventTitle, eventDetails }) {
  if (!isSmtpConfigured() || !user?.email) return { sent: false };
  const safeName = user?.name || 'Client';
  const subject = `FINAXIS Account Security Notice: ${eventTitle}`;
  const text = `Dear ${safeName},\n\n${eventTitle}\n${eventDetails}\n\nDate: ${new Date().toUTCString()}\n\nIf you did not recognise this activity, change your password immediately and review your active sessions.`;
  const html = renderFinaxisLayout({
    preheader: eventTitle,
    heading: eventTitle,
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:14.5px;line-height:1.6;color:#27312c;">
        Dear <strong>${escapeHtml(safeName)}</strong>, this is an automated security notification for your FINAXIS Client Portal account (<strong>${escapeHtml(user.email)}</strong>).
      </p>
      <div style="padding:14px 16px;background:#FFFFFF;border:1px solid rgba(15,51,37,0.14);border-left:4px solid #0F3325;border-radius:6px;font-size:13.5px;line-height:1.6;color:#27312c;">
        ${escapeHtml(eventDetails)}
      </div>
      <p style="margin:14px 0 0;font-size:12.5px;color:#5b6560;">
        Timestamp: ${escapeHtml(new Date().toUTCString())}
      </p>
    `
  });

  return sendMailStrictly({ to: user.email, subject, text, html }).catch(() => ({ sent: false }));
}
