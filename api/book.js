// Emails a "Book a call" request to the site owner through Resend.
// Needs two environment variables in Vercel: RESEND_API_KEY and BOOKING_TO_EMAIL.
const FROM = "Ascend Retain <bookings@mail.ascendapi.store>";
const EMAIL = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const body = req.body || {};
  // Hidden field that people never see; bots tend to fill it.
  if (body.website) return res.status(200).json({ ok: true });

  const email = typeof body.email === "string" ? body.email.trim() : "";
  if (email.length > 254 || !EMAIL.test(email)) {
    return res.status(400).json({ error: "Invalid email" });
  }
  const { RESEND_API_KEY, BOOKING_TO_EMAIL } = process.env;
  if (!RESEND_API_KEY || !BOOKING_TO_EMAIL) {
    console.error("Booking form is missing RESEND_API_KEY or BOOKING_TO_EMAIL");
    return res.status(500).json({ error: "Not configured" });
  }
  try {
    const sent = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: [BOOKING_TO_EMAIL],
        reply_to: email,
        subject: "New call request: " + email,
        text: email + " asked to book a call on Ascend Retain.\n\nReply to this email to arrange a time."
      })
    });
    if (!sent.ok) {
      console.error("Resend rejected the booking email", sent.status, await sent.text());
      return res.status(502).json({ error: "Send failed" });
    }
  } catch (error) {
    console.error("Could not reach Resend", error);
    return res.status(502).json({ error: "Send failed" });
  }
  return res.status(200).json({ ok: true });
};
