// Receives the Data Readiness Review form (assessment.html) and emails it to Tyson.
// Needs RESEND_API_KEY. If TURNSTILE_SECRET_KEY is set, the human check is verified too.
const TO = ['tysondjoseph@gmail.com'];
const MAX = 2000;

function clean(value, max = MAX) {
  return String(value || '').trim().slice(0, max);
}

function list(value) {
  return Array.isArray(value) ? value.map((v) => clean(v, 200)).filter(Boolean).slice(0, 12) : [];
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', 'https://randstechnology.tech');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed.' });

  try {
    const d = req.body || {};

    // Bots: honeypot filled in, or form sent too fast. Pretend it worked.
    if (clean(d.website) || Number(d.elapsedMs) < 5000) {
      return res.status(200).json({ message: 'Thanks. Your answers were received.' });
    }

    const secret = process.env.TURNSTILE_SECRET_KEY;
    if (secret) {
      const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ secret, response: clean(d.turnstileToken) })
      }).then((r) => r.json()).catch(() => ({ success: false }));
      if (!check.success) {
        return res.status(400).json({ message: 'The security check failed. Please refresh the page and try again.' });
      }
    }

    const a = {
      name: clean(d.name, 120),
      institution: clean(d.institution, 160),
      role: clean(d.role, 160),
      email: clean(d.email, 200),
      systems: list(d.systems),
      mismatches: list(d.mismatches),
      manualReports: list(d.manualReports),
      firstAutomation: clean(d.firstAutomation),
      signOff: list(d.signOff),
      sensitivity: clean(d.sensitivity, 100),
      shareMethod: clean(d.shareMethod, 100),
      timing: clean(d.timing, 100),
      notes: clean(d.notes)
    };

    if (!a.name || !a.institution || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email)) {
      return res.status(400).json({ message: 'Please enter your name, institution and a valid work email.' });
    }
    if (!a.systems.length || !a.mismatches.length || !a.manualReports.length || !a.signOff.length ||
        !a.sensitivity || !a.shareMethod || !a.timing) {
      return res.status(400).json({ message: 'Please answer every question before sending.' });
    }

    const resendKey = process.env.RESEND_API_KEY;
    if (!resendKey) {
      return res.status(503).json({ message: 'The form is not fully set up yet. Please email tysondjoseph@gmail.com.' });
    }

    const bullets = (items) => items.map((i) => `  - ${i}`).join('\n');
    const text = [
      'New Data Readiness Review submission',
      '',
      `Name: ${a.name}`,
      `Institution: ${a.institution}`,
      `Office or title: ${a.role || '(not given)'}`,
      `Email: ${a.email}`,
      '',
      '1. Where the data lives:', bullets(a.systems),
      '2. Where numbers stop agreeing:', bullets(a.mismatches),
      '3. Reports built by hand:', bullets(a.manualReports),
      `4. First thing to automate: ${a.firstAutomation || '(left blank)'}`,
      '5. Needs sign-off:', bullets(a.signOff),
      `6. Data sensitivity: ${a.sensitivity}`,
      `7. How to share setup: ${a.shareMethod}`,
      `8. What's prompting this: ${a.timing}`,
      '',
      `Notes: ${a.notes || '(none)'}`
    ].join('\n');

    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'R & S Technologies <onboarding@resend.dev>',
        to: TO,
        reply_to: a.email,
        subject: `Readiness check: ${a.institution} - ${a.name}`,
        text
      })
    });

    if (!sent.ok) {
      console.error('Resend request failed:', await sent.text());
      return res.status(502).json({ message: 'We could not send your answers right now. Please email tysondjoseph@gmail.com.' });
    }

    return res.status(200).json({
      message: 'Thanks. Tyson will read your answers himself and reply within two business days.'
    });
  } catch (error) {
    console.error('Assessment handler error:', error);
    return res.status(500).json({ message: 'We could not send your answers right now. Please email tysondjoseph@gmail.com.' });
  }
}
