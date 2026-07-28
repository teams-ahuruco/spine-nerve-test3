module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const toEmail = process.env.APPOINTMENT_TO_EMAIL || 'spineandnervecenterghana@gmail.com';
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || 'Spine & Nerve Ghana <onboarding@resend.dev>';

  if (!apiKey) {
    return res.status(500).json({ error: 'RESEND_API_KEY is missing' });
  }

  try {
    const data = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!data?.fullName || !data?.phone || !data?.email || !data?.preferredDate) {
      return res.status(400).json({ error: 'Missing required fields' });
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
      return res.status(500).json({ error: `Resend error: ${errorBody}` });
    }

    return res.status(200).json({ ok: true });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Failed to send email' });
  }
};
