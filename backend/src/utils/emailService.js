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

function parseFromHeader(fromValue, fallbackEmail) {
  const raw = (fromValue || '').trim().replace(/^["']+|["']+$/g, '').trim();
  const match = raw.match(/^(.*?)\s*<([^>]+)>$/);
  if (match) {
    return {
      name: match[1].replace(/^["']|["']$/g, '').trim() || 'CodeLearn',
      email: match[2].trim()
    };
  }
  return {
    name: 'CodeLearn',
    email: raw || fallbackEmail || 'no-reply@codelearn.local'
  };
}

export function isSmtpConfigured() {
  const cfg = getSmtpConfig();
  if (!cfg.host || !cfg.user || !cfg.pass) return false;
  if (cfg.user === 'your_gmail@gmail.com' || cfg.user === 'your_email@gmail.com' || cfg.pass === 'your_16_char_app_password') {
    return false;
  }
  return true;
}

async function sendViaGmailWebhook({ webhookUrl, secret, to, mailPayload }) {
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    redirect: 'follow',
    body: JSON.stringify({
      secret: secret || '',
      to,
      subject: mailPayload.subject,
      text: mailPayload.text,
      html: mailPayload.html,
      fromName: parseFromHeader(mailPayload.from).name
    }),
    signal: AbortSignal.timeout(10000)
  });

  const bodyText = await res.text().catch(() => '');
  if (!res.ok) {
    const err = new Error(`Gmail Web App error (${res.status}): ${bodyText.slice(0, 200)}`);
    err.code = `GMAIL_WEBHOOK_${res.status}`;
    throw err;
  }

  let parsed = null;
  try {
    parsed = JSON.parse(bodyText);
  } catch {
    throw new Error('Gmail Web App returned invalid response. Ensure Web App access is set to "Anyone".');
  }

  if (!parsed?.ok) {
    throw new Error(parsed?.error || 'Gmail Web App rejected email request.');
  }
}

async function sendViaBrevoApi({ apiKey, from, to, name, mailPayload }) {
  const sender = parseFromHeader(from, process.env.SMTP_USER?.trim());
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': apiKey
    },
    body: JSON.stringify({
      sender: { name: sender.name, email: sender.email },
      to: [{ email: to, name: name || to }],
      subject: mailPayload.subject,
      textContent: mailPayload.text,
      htmlContent: mailPayload.html
    }),
    signal: AbortSignal.timeout(8000)
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    const err = new Error(`Brevo API error (${res.status}): ${body}`);
    err.code = `BREVO_${res.status}`;
    throw err;
  }
}

async function sendViaResendApi({ apiKey, from, to, mailPayload }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: mailPayload.subject,
      text: mailPayload.text,
      html: mailPayload.html
    }),
    signal: AbortSignal.timeout(8000)
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    const err = new Error(`Resend API error (${res.status}): ${body}`);
    err.code = `RESEND_${res.status}`;
    throw err;
  }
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
  const gmailWebhookUrl = process.env.GMAIL_WEBHOOK_URL?.trim() || '';
  const gmailWebhookSecret = process.env.GMAIL_WEBHOOK_SECRET?.trim() || '';
  const brevoApiKey = process.env.BREVO_API_KEY?.trim() || '';
  const resendApiKey = process.env.RESEND_API_KEY?.trim() || '';
  const mailPayload = buildMailPayload(cfg, { to, name, verifyUrl });

  try {
    // 1. Prefer HTTPS Mail Transports (port 443 — never blocked on Railway/Render free plans)
    if (gmailWebhookUrl) {
      await sendViaGmailWebhook({
        webhookUrl: gmailWebhookUrl,
        secret: gmailWebhookSecret,
        to,
        mailPayload
      });
      return { sent: true, mode: 'gmail-webhook' };
    }

    if (brevoApiKey) {
      await sendViaBrevoApi({ apiKey: brevoApiKey, from: cfg.from, to, name, mailPayload });
      return { sent: true, mode: 'brevo-api' };
    }

    if (resendApiKey) {
      await sendViaResendApi({ apiKey: resendApiKey, from: cfg.from, to, mailPayload });
      return { sent: true, mode: 'resend-api' };
    }

    // 2. Fallback to direct SMTP if configured
    if (!isSmtpConfigured()) {
      console.log(`[Auth] Verification link for ${to}: ${verifyUrl}`);
      return { sent: false, mode: 'dev' };
    }

    try {
      await attemptSend(cfg, cfg.port, cfg.secure, mailPayload);
      return { sent: true, mode: 'smtp' };
    } catch (err) {
      // If default port 587 fails due to socket block, try SSL port 465 once
      const isNetworkErr = ['ESOCKET', 'ETIMEDOUT', 'ECONNREFUSED', 'EHOSTUNREACH'].includes(err.code);
      if (isNetworkErr && cfg.port !== 465) {
        await attemptSend(cfg, 465, true, mailPayload);
        return { sent: true, mode: 'smtp' };
      }
      throw err;
    }
  } catch (err) {
    console.warn(`[Auth] Email delivery unavailable (${err.code || err.message}).`);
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
