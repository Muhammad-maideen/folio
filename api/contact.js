const nodemailer = require('nodemailer');

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const rateBuckets = new Map();

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function isRateLimited(ip) {
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX_REQUESTS;
}

function stripHeaderBreaks(value) {
  return String(value || '').replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function applyLocalDevCors(req, res) {
  const origin = req.headers.origin;
  if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function createTransporter() {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '').trim();
  if (!user || !pass) {
    return null;
  }

  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass }
  });
}

async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  return new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    const MAX_BYTES = 32 * 1024;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

module.exports = async function contactHandler(req, res) {
  applyLocalDevCors(req, res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }

  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    return sendJson(res, 429, {
      ok: false,
      error: 'Too many requests. Please wait a few minutes and try again.'
    });
  }

  let body;
  try {
    body = await parseJsonBody(req);
  } catch (err) {
    const status = err.message === 'Payload too large' ? 413 : 400;
    return sendJson(res, status, { ok: false, error: err.message });
  }

  // Honeypot check: bots filling hidden "website" field get silent 200
  if (body.website && String(body.website).trim() !== '') {
    return sendJson(res, 200, { ok: true, message: 'Message sent.' });
  }

  const name = stripHeaderBreaks(body.name).slice(0, 120);
  const email = stripHeaderBreaks(body.email).slice(0, 160);
  const company = stripHeaderBreaks(body.company).slice(0, 140);
  const topic = stripHeaderBreaks(body.topic || 'Frontend Developer Role').slice(0, 120);
  const workMode = stripHeaderBreaks(body.workMode || 'Not specified').slice(0, 80);
  const interviewSlot = stripHeaderBreaks(body.interviewSlot || 'Flexible / To be scheduled').slice(0, 140);
  const message = String(body.message || '').trim().slice(0, 4000);

  if (!name || !email || !company || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return sendJson(res, 400, {
      ok: false,
      error: 'Please provide your name, work email, company name, and interview details.'
    });
  }

  const transporter = createTransporter();
  if (!transporter) {
    return sendJson(res, 500, {
      ok: false,
      error: 'SMTP server is not configured on this environment.'
    });
  }

  const smtpUser = process.env.SMTP_USER.trim();
  const recipient = (process.env.CONTACT_TO || smtpUser).trim();

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeCompany = escapeHtml(company);
  const safeTopic = escapeHtml(topic);
  const safeWorkMode = escapeHtml(workMode);
  const safeInterviewSlot = escapeHtml(interviewSlot);
  const safeMessageHtml = escapeHtml(message).replace(/\r?\n/g, '<br />');

  try {
    await transporter.sendMail({
      from: `"${company} Hiring Team" <${smtpUser}>`,
      to: recipient,
      replyTo: `"${name}" <${email}>`,
      subject: `[Interview Opportunity] ${topic} at ${company} — ${name}`,
      text: `New Interview Invitation\n\nCompany: ${company}\nRecruiter / Hiring Manager: ${name}\nWork Email: ${email}\nRole: ${topic}\nWork Mode: ${workMode}\nPreferred Interview Time: ${interviewSlot}\n\nDetails:\n${message}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #0f1012; color: #e2e8f0; border-radius: 12px; border: 1px solid #272a33;">
          <h2 style="margin: 0 0 16px; color: #c1f24d; font-size: 20px;">New Job / Interview Opportunity</h2>
          <p style="margin: 6px 0;"><strong>Company:</strong> ${safeCompany}</p>
          <p style="margin: 6px 0;"><strong>Recruiter / Hiring Manager:</strong> ${safeName}</p>
          <p style="margin: 6px 0;"><strong>Work Email:</strong> <a href="mailto:${safeEmail}" style="color: #c1f24d;">${safeEmail}</a></p>
          <p style="margin: 6px 0;"><strong>Role:</strong> ${safeTopic}</p>
          <p style="margin: 6px 0;"><strong>Work Mode:</strong> ${safeWorkMode}</p>
          <p style="margin: 6px 0;"><strong>Preferred Interview Time:</strong> ${safeInterviewSlot}</p>
          <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.12); margin: 18px 0;" />
          <p style="margin: 0 0 8px; font-weight: 600; color: #ffffff;">Role &amp; Interview Details:</p>
          <div style="line-height: 1.65; color: #cbd5e1; white-space: normal;">${safeMessageHtml}</div>
        </div>
      `
    });

    return sendJson(res, 200, {
      ok: true,
      message: 'Interview invitation sent successfully! Thank you for reaching out.'
    });
  } catch (err) {
    console.error('SMTP send error:', err);
    return sendJson(res, 502, {
      ok: false,
      error: 'Unable to send email right now. Please try again or email directly.'
    });
  }
};
