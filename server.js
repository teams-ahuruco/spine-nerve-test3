const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 3000);
const TO_EMAIL = process.env.APPOINTMENT_TO_EMAIL || 'spineandnervecenterghana@gmail.com';
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const RESEND_FROM = process.env.RESEND_FROM || 'Spine & Nerve Ghana <onboarding@resend.dev>';

function loadDotEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf8');
  raw.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx < 0) return;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  });
}

loadDotEnv();

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function mimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return (
    {
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.ico': 'image/x-icon',
      '.mp4': 'video/mp4',
      '.m4v': 'video/mp4',
      '.webm': 'video/webm',
      '.ogv': 'video/ogg',
      '.mov': 'video/quicktime'
    }[ext] || 'application/octet-stream'
  );
}

function appointmentHtml(data) {
  return `
    <h2>New Appointment Request</h2>
    <p><strong>Booking ID:</strong> ${data.bookingId}</p>
    <p><strong>Full Name:</strong> ${data.fullName}</p>
    <p><strong>Phone:</strong> ${data.phone}</p>
    <p><strong>Email:</strong> ${data.email}</p>
    <p><strong>Preferred Location:</strong> ${data.preferredLocation}</p>
    <p><strong>Preferred Date:</strong> ${data.preferredDate}</p>
    <p><strong>Condition Type:</strong> ${data.conditionType}</p>
    <p><strong>Message:</strong></p>
    <p>${(data.message || 'N/A').replace(/\n/g, '<br/>')}</p>
  `;
}

async function sendResendEmail(data) {
  const apiKey = process.env.RESEND_API_KEY || RESEND_API_KEY;
  const from = process.env.RESEND_FROM || RESEND_FROM;
  if (!apiKey) throw new Error('RESEND_API_KEY is missing in .env');

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from,
      to: [TO_EMAIL],
      subject: `New Appointment Request (${data.bookingId})`,
      reply_to: data.email,
      html: appointmentHtml(data)
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Resend error: ${body}`);
  }
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

async function sendNewsletterEmail(email) {
  const apiKey = process.env.RESEND_API_KEY || RESEND_API_KEY;
  const from = process.env.RESEND_FROM || RESEND_FROM;
  if (!apiKey) throw new Error('RESEND_API_KEY is missing in .env');

  const safeEmail = String(email)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from,
      to: [TO_EMAIL],
      subject: `Newsletter signup: ${email}`,
      reply_to: email,
      html: `
        <h2>New Newsletter Signup</h2>
        <p>Someone subscribed via the Spine &amp; Nerve Ghana website.</p>
        <p><strong>Subscriber email:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a></p>
        <p><strong>Submitted:</strong> ${new Date().toISOString()}</p>
      `
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Resend error: ${body}`);
  }
}

async function handleAppointment(req, res) {
  let body = '';
  req.on('data', (chunk) => {
    body += chunk.toString();
    if (body.length > 1_000_000) req.destroy();
  });

  req.on('end', async () => {
    try {
      const data = JSON.parse(body || '{}');
      if (!data.fullName || !data.phone || !data.email || !data.preferredDate) {
        return json(res, 400, { error: 'Missing required fields' });
      }
      await sendResendEmail(data);
      json(res, 200, { ok: true });
    } catch (error) {
      json(res, 500, { error: error.message || 'Failed to send email' });
    }
  });
}

async function handleNewsletter(req, res) {
  let body = '';
  req.on('data', (chunk) => {
    body += chunk.toString();
    if (body.length > 1_000_000) req.destroy();
  });

  req.on('end', async () => {
    try {
      const data = JSON.parse(body || '{}');
      const email = String(data.email || '').trim().toLowerCase();
      if (!isValidEmail(email)) {
        return json(res, 400, { error: 'A valid email address is required' });
      }
      await sendNewsletterEmail(email);
      json(res, 200, { ok: true });
    } catch (error) {
      json(res, 500, { error: error.message || 'Failed to send newsletter email' });
    }
  });
}

function serveStatic(req, res) {
  const parsed = new URL(req.url, `http://${req.headers.host}`);
  let pathname = decodeURIComponent(parsed.pathname);
  if (pathname === '/') pathname = '/index.html';
  const safePath = path.normalize(path.join(ROOT, pathname));

  if (!safePath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(safePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const type = mimeType(safePath);
    const total = stat.size;
    const range = req.headers.range;

    if (range) {
      const match = /bytes=(\d*)-(\d*)/.exec(range);
      let start = match && match[1] ? parseInt(match[1], 10) : 0;
      let end = match && match[2] ? parseInt(match[2], 10) : total - 1;
      if (isNaN(start) || start < 0) start = 0;
      if (isNaN(end) || end >= total) end = total - 1;
      if (start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        'Content-Type': type,
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1
      });
      fs.createReadStream(safePath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': total,
      'Accept-Ranges': 'bytes'
    });
    fs.createReadStream(safePath).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const parsed = new URL(req.url, `http://${req.headers.host}`);
  if (req.method === 'POST' && parsed.pathname === '/api/appointments') {
    return handleAppointment(req, res);
  }
  if (req.method === 'POST' && parsed.pathname === '/api/newsletter') {
    return handleNewsletter(req, res);
  }
  if (req.method === 'GET') {
    return serveStatic(req, res);
  }
  res.writeHead(405);
  res.end('Method not allowed');
});

server.listen(PORT, () => {
  console.log(`Local server running at http://localhost:${PORT}`);
});
