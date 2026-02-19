import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const APP_URL = "https://id-preview--0470c19c-90a8-4f47-b96f-12e2c0ce5fd7.lovable.app";

function emailShell(bodyContent: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MediBricks</title>
</head>
<body style="margin:0;padding:0;background-color:#f0f4f8;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f0f4f8;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" role="presentation" style="max-width:600px;width:100%;">
          <tr>
            <td style="background:linear-gradient(135deg,#1e3a5f 0%,#2563eb 100%);border-radius:12px 12px 0 0;padding:32px 40px;text-align:center;">
              <div style="display:inline-flex;align-items:center;gap:10px;">
                <span style="font-size:28px;font-weight:800;color:#ffffff;letter-spacing:-0.5px;">Medi<span style="color:#93c5fd;">Bricks</span></span>
              </div>
              <p style="margin:6px 0 0;color:#bfdbfe;font-size:13px;letter-spacing:0.5px;text-transform:uppercase;">Healthcare Staffing Platform</p>
            </td>
          </tr>
          <tr>
            <td style="background:#ffffff;padding:40px;border-left:1px solid #e2e8f0;border-right:1px solid #e2e8f0;">
              ${bodyContent}
            </td>
          </tr>
          <tr>
            <td style="background:#1e3a5f;border-radius:0 0 12px 12px;padding:24px 40px;text-align:center;">
              <p style="margin:0;color:#93c5fd;font-size:12px;">© 2025 MediBricks · Healthcare Staffing Platform</p>
              <p style="margin:6px 0 0;color:#4a6fa5;font-size:11px;">This email was sent automatically. Please do not reply to this email.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function infoRow(label: string, value: string): string {
  return `<tr>
    <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td width="40%" style="color:#64748b;font-size:13px;font-weight:500;">${label}</td>
          <td style="color:#0f172a;font-size:13px;font-weight:600;">${value}</td>
        </tr>
      </table>
    </td>
  </tr>`;
}

function sectionBox(title: string, rows: string): string {
  return `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:20px 24px;margin-bottom:24px;">
    <p style="margin:0 0 14px;font-size:11px;font-weight:700;color:#64748b;letter-spacing:1px;text-transform:uppercase;">${title}</p>
    <table width="100%" cellpadding="0" cellspacing="0">${rows}</table>
  </div>`;
}

function ctaButton(href: string, label: string): string {
  return `<div style="text-align:center;margin-top:32px;">
    <a href="${href}" style="display:inline-block;background:linear-gradient(135deg,#1e3a5f,#2563eb);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:8px;font-size:15px;font-weight:700;letter-spacing:0.3px;">
      ${label} &rarr;
    </a>
  </div>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
  if (!RESEND_API_KEY) {
    return new Response(JSON.stringify({ error: "Missing RESEND_API_KEY" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const { emailType = "accepted" } = await req.json().catch(() => ({}));
  const TO = "gagan.ping@gmail.com";
  const results = [];

  // ── Email 1: Professional receives "Accepted" notification ──────────────────
  if (emailType === "accepted" || emailType === "both") {
    const positionRows =
      infoRow("Position", "Senior Cardiologist") +
      infoRow("Hospital", "Apollo Hospital, Mumbai") +
      infoRow("Location", "Mumbai, Maharashtra") +
      infoRow("Department", "Cardiology") +
      infoRow("Shift Date", "Saturday, 22 February 2025") +
      infoRow("Shift Time", "08:00 – 16:00") +
      infoRow("Compensation", "₹2,500/hour");

    const body = `
      <p style="font-size:16px;color:#0f172a;margin:0 0 8px;font-weight:600;">Dear Dr. Gaurav Dogra,</p>
      <p style="font-size:14px;color:#475569;line-height:1.7;margin:0 0 24px;">
        We're thrilled to let you know that <strong style="color:#0f172a;">Apollo Hospital, Mumbai</strong> has reviewed your application and decided to move forward with you for the shift below. The hospital team will reach out to you directly to confirm the final schedule and any on-boarding requirements.
      </p>
      <div style="display:flex;align-items:center;gap:12px;background:#dcfce7;border:1px solid #bbf7d0;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
        <span style="font-size:20px;font-weight:800;color:#15803d;">✓</span>
        <span style="font-size:15px;font-weight:700;color:#15803d;">Application Accepted</span>
      </div>
      ${sectionBox("Shift Details", positionRows)}
      <div style="background:#eff6ff;border-left:4px solid #2563eb;border-radius:0 8px 8px 0;padding:16px 20px;margin-bottom:24px;">
        <p style="margin:0;font-size:13px;font-weight:700;color:#1e40af;margin-bottom:6px;">Next Steps</p>
        <p style="margin:0;font-size:13px;color:#1e40af;line-height:1.6;">The hospital will contact you soon. You can also log in to your MediBricks dashboard to view the full shift details and the hospital's contact information.</p>
      </div>
      ${ctaButton(`${APP_URL}/dashboard`, "View My Applications")}
    `;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "MediBricks <onboarding@resend.dev>",
        to: [TO],
        subject: "🎉 Congratulations! Your application for Senior Cardiologist was accepted",
        html: emailShell(body),
      }),
    });
    results.push({ type: "accepted_to_professional", result: await res.json() });
  }

  // ── Email 2: Hospital receives "New Application" notification ───────────────
  if (emailType === "new_application" || emailType === "both") {
    const positionRows =
      infoRow("Position", "Senior Cardiologist") +
      infoRow("Department", "Cardiology") +
      infoRow("Shift Date", "Saturday, 22 February 2025") +
      infoRow("Shift Time", "08:00 – 16:00");

    const applicantRows =
      infoRow("Name", "Dr. Gaurav Dogra") +
      infoRow("Specialization", "Cardiology") +
      infoRow("Experience", "8 years");

    const body = `
      <p style="font-size:16px;color:#0f172a;margin:0 0 8px;font-weight:600;">Dear Apollo Hospital Team,</p>
      <p style="font-size:14px;color:#475569;line-height:1.7;margin:0 0 24px;">
        A healthcare professional has submitted an application for one of your open shifts on <strong style="color:#0f172a;">MediBricks</strong>. Please review the details below and respond at your earliest convenience.
      </p>
      ${sectionBox("Shift Details", positionRows)}
      ${sectionBox("Applicant Profile", applicantRows)}
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:20px 24px;margin-bottom:24px;">
        <p style="margin:0 0 10px;font-size:11px;font-weight:700;color:#64748b;letter-spacing:1px;text-transform:uppercase;">Cover Letter</p>
        <p style="margin:0;font-size:14px;color:#334155;line-height:1.8;font-style:italic;">"I am a board-certified cardiologist with 8 years of experience in interventional cardiology. I have worked in high-volume cardiac centres across India and am fully comfortable working independently during shifts. I am available for the requested shift and look forward to contributing to your team."</p>
      </div>
      <div style="background:#eff6ff;border-left:4px solid #2563eb;border-radius:0 8px 8px 0;padding:16px 20px;margin-bottom:24px;">
        <p style="margin:0;font-size:13px;font-weight:700;color:#1e40af;margin-bottom:6px;">Action Required</p>
        <p style="margin:0;font-size:13px;color:#1e40af;line-height:1.6;">Log in to your MediBricks dashboard to view the full applicant profile and accept or reject this application.</p>
      </div>
      ${ctaButton(`${APP_URL}/dashboard`, "Review Application")}
    `;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "MediBricks <onboarding@resend.dev>",
        to: [TO],
        subject: "New application received for Senior Cardiologist — Dr. Gaurav Dogra",
        html: emailShell(body),
      }),
    });
    results.push({ type: "new_application_to_hospital", result: await res.json() });
  }

  return new Response(JSON.stringify({ success: true, results }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
