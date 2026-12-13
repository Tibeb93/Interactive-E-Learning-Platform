import nodemailer from 'nodemailer';

function getSmtpConfig() {
  const rawPass = process.env.SMTP_PASS?.trim() || '';
  return {
    host: process.env.SMTP_HOST?.trim() || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER?.trim() || '',
    // Strip spaces from 16-char Google App Passwords safely
    pass: rawPass.replace(/\s+/g, ''),
    from: process.env.SMTP_FROM?.trim() || 'CodeLearn <no-reply@codelearn.local>'
  };
}

export function isSmtpConfigured() {
  const cfg = getSmtpConfig();
  if (!cfg.host || !cfg.user || !cfg.pass) return false;
  if (cfg.user === 'your_gmail@gmail.com' || cfg.pass === 'your_16_char_app_password') {
    return false;
  }
  return true;
}

function buildMailPayload(cfg, { to, name, verifyUrl }) {
  return {
    from: cfg.from,
    to,
    subject: 'Verify your CodeLearn email address',
    text: `Hi ${name || 'Learner'},\n\nPlease verify your email address to activate your CodeLearn account:\n${verifyUrl}\n\nThis link expires in 24 hours.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; color: #0f172a;">
        <h2 style="margin-bottom: 8px;">Verify your email address</h2>
        <p style="color: #475569; font-size: 14px; line-height: 1.5;">
          Hi ${name || 'there'}, click the button below to confirm that <strong>${to}</strong> belongs to you and activate your account.
        </p>
        <p style="margin: 24px 0;">
          <a href="${verifyUrl}" style="background-color: #4f46e5; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; display: inline-block;">
            Verify Email Address
          </a>
        </p>
        <p style="color: #64748b; font-size: 12px;">
          If the button does not work, copy and paste this link into your browser:<br />
          <a href="${verifyUrl}" style="color: #4f46e5;">${verifyUrl}</a>
        </p>
        <p style="color: #94a3b8; font-size: 11px; margin-top: 24px;">This verification link expires in 24 hours.</p>
      </div>
    `
  };
}

async function attemptSend(cfg, port, secure, mailPayload) {
  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port,
    secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass
    },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 7000
  });
  await transporter.sendMail(mailPayload);
}

/**
 * Sends a verification email via SMTP when configured in .env.
 * Falls back cleanly in local development if SMTP ports are blocked/unreachable.
 */
export async function sendVerificationEmail({ to, name, verifyUrl }) {
  const cfg = getSmtpConfig();

  if (!isSmtpConfigured()) {
    console.log(`[Auth] Verification link for ${to}: ${verifyUrl}`);
    return { sent: false, mode: 'dev' };
  }

  const mailPayload = buildMailPayload(cfg, { to, name, verifyUrl });

  try {
    await attemptSend(cfg, cfg.port, cfg.secure, mailPayload);
    return { sent: true, mode: 'smtp' };
  } catch (err) {
    // If default port 587 fails due to socket block, try SSL port 465 once
    const isNetworkErr = ['ESOCKET', 'ETIMEDOUT', 'ECONNREFUSED', 'EHOSTUNREACH'].includes(err.code);
    if (isNetworkErr && cfg.port !== 465) {
      try {
        await attemptSend(cfg, 465, true, mailPayload);
        return { sent: true, mode: 'smtp' };
      } catch (err465) {
        err = err465;
      }
    }

    console.warn(`[Auth] SMTP delivery unavailable (${err.code || err.message}).`);
    console.log(`[Auth] Verification link for ${to}: ${verifyUrl}`);

    if (process.env.NODE_ENV !== 'production') {
      return {
        sent: false,
        mode: 'dev-fallback',
        smtpError: err.code || err.message
      };
    }

    throw err;
  }
}
