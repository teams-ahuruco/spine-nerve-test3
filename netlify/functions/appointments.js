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
    if (!data.fullName || !data.phone || !data.email || !data.preferredDate) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Missing required fields' })
      };
    }

    const html = `
      <h2>New Appointment Request</h2>
      <p><strong>Booking ID:</strong> ${data.bookingId || 'N/A'}</p>
      <p><strong>Full Name:</strong> ${data.fullName}</p>
      <p><strong>Phone:</strong> ${data.phone}</p>
      <p><strong>Email:</strong> ${data.email}</p>
      <p><strong>Preferred Location:</strong> ${data.preferredLocation || 'N/A'}</p>
      <p><strong>Preferred Date:</strong> ${data.preferredDate}</p>
      <p><strong>Condition Type:</strong> ${data.conditionType || 'N/A'}</p>
      <p><strong>Message:</strong></p>
      <p>${(data.message || 'N/A').replace(/\n/g, '<br/>')}</p>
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
        subject: `New Appointment Request (${data.bookingId || 'No ID'})`,
        reply_to: data.email,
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
      body: JSON.stringify({ error: error.message || 'Failed to send email' })
    };
  }
};
