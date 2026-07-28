function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  const toEmail = process.env.APPOINTMENT_TO_EMAIL || 'spineandnervecenterghana@gmail.com';
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || 'Spine & Nerve Ghana <onboarding@resend.dev>';

  if (!apiKey) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'RESEND_API_KEY is missing' })
    };
  }

  try {
    const data = JSON.parse(event.body || '{}');
    const email = String(data.email || '').trim().toLowerCase();

    if (!isValidEmail(email)) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'A valid email address is required' })
      };
    }

    const safeEmail = escapeHtml(email);
    const html = `
      <h2>New Newsletter Signup</h2>
      <p>Someone subscribed via the Spine &amp; Nerve Ghana website.</p>
      <p><strong>Subscriber email:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a></p>
      <p><strong>Submitted:</strong> ${escapeHtml(new Date().toISOString())}</p>
    `;

    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from,
        to: [toEmail],
        subject: `Newsletter signup: ${email}`,
        reply_to: email,
        html
      })
    });

    if (!resendResponse.ok) {
      const errorBody = await resendResponse.text();
      return {
        statusCode: 500,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: `Resend error: ${errorBody}` })
      };
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: error.message || 'Failed to send newsletter email' })
    };
  }
};
