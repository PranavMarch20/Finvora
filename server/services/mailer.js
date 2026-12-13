import nodemailer from 'nodemailer';

let cachedTransporter = null;
let cachedConfigKey = '';

function readSmtpConfig() {
  return {
    host: String(process.env.SMTP_HOST || '').trim(),
    port: Number(process.env.SMTP_PORT || 587),
    user: String(process.env.SMTP_USER || '').trim(),
    pass: String(process.env.SMTP_PASS || '').trim(),
    from: String(process.env.SMTP_FROM || process.env.SMTP_USER || 'advisory@finaxis.in').trim()
  };
}

export function isSmtpConfigured() {
  const { host, user, pass } = readSmtpConfig();
  return Boolean(
    host &&
    user &&
    pass &&
    !host.includes('example.com') &&
    !user.includes('your_')
  );
}

function getTransporter() {
  const cfg = readSmtpConfig();
  if (!cfg.host || !cfg.user || !cfg.pass) return null;

  const key = `${cfg.host}|${cfg.port}|${cfg.user}|${cfg.pass}`;
  if (cachedTransporter && cachedConfigKey === key) {
    return { transporter: cachedTransporter, from: cfg.from };
  }

  cachedTransporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.port === 465,
    auth: { user: cfg.user, pass: cfg.pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });
  cachedConfigKey = key;
  return { transporter: cachedTransporter, from: cfg.from };
}

export async function sendMailStrictly({ to, subject, text, html }) {
  if (!to) {
    return { sent: false, reason: 'Recipient email address is required.' };
  }

  const client = getTransporter();
  if (!client) {
    return { sent: false, configured: false, reason: 'Email transport is not configured.' };
  }

  try {
    const info = await client.transporter.sendMail({
      from: `"FINAXIS Advisory" <${client.from}>`,
      to,
      subject,
      text,
      html
    });
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    console.warn(`Email delivery error for ${to}:`, err.message);
    return { sent: false, configured: true, reason: err.message };
  }
}

export async function sendMailSafely({ to, subject, text, html }) {
  return sendMailStrictly({ to, subject, text, html });
}
