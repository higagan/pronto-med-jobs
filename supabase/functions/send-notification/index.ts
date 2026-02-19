import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface NotificationPayload {
  type: "application_status_changed" | "new_application";
  applicationId: string;
}

const APP_URL = "https://id-preview--0470c19c-90a8-4f47-b96f-12e2c0ce5fd7.lovable.app";

// ─── Shared email shell ──────────────────────────────────────────────────────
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

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#1e3a5f 0%,#2563eb 100%);border-radius:12px 12px 0 0;padding:32px 40px;text-align:center;">
              <div style="display:inline-flex;align-items:center;gap:10px;">
                <span style="font-size:28px;font-weight:800;color:#ffffff;letter-spacing:-0.5px;">Medi<span style="color:#93c5fd;">Bricks</span></span>
              </div>
              <p style="margin:6px 0 0;color:#bfdbfe;font-size:13px;letter-spacing:0.5px;text-transform:uppercase;">Healthcare Staffing Platform</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="background:#ffffff;padding:40px;border-left:1px solid #e2e8f0;border-right:1px solid #e2e8f0;">
              ${bodyContent}
            </td>
          </tr>

          <!-- Footer -->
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

// ─── Divider ─────────────────────────────────────────────────────────────────
const divider = `<tr><td style="padding:0;"><div style="border-top:1px solid #e2e8f0;margin:28px 0;"></div></td></tr>`;

// ─── Info row helper ──────────────────────────────────────────────────────────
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

// ─── Section box ─────────────────────────────────────────────────────────────
function sectionBox(title: string, rows: string): string {
  return `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:20px 24px;margin-bottom:24px;">
    <p style="margin:0 0 14px;font-size:11px;font-weight:700;color:#64748b;letter-spacing:1px;text-transform:uppercase;">${title}</p>
    <table width="100%" cellpadding="0" cellspacing="0">${rows}</table>
  </div>`;
}

// ─── CTA button ──────────────────────────────────────────────────────────────
function ctaButton(href: string, label: string): string {
  return `<div style="text-align:center;margin-top:32px;">
    <a href="${href}" style="display:inline-block;background:linear-gradient(135deg,#1e3a5f,#2563eb);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:8px;font-size:15px;font-weight:700;letter-spacing:0.3px;">
      ${label} &rarr;
    </a>
  </div>`;
}

// ─── Status badge ─────────────────────────────────────────────────────────────
function statusBadge(accepted: boolean): string {
  const bg = accepted ? "#dcfce7" : "#fee2e2";
  const border = accepted ? "#bbf7d0" : "#fecaca";
  const color = accepted ? "#15803d" : "#b91c1c";
  const icon = accepted ? "✓" : "✕";
  const label = accepted ? "Application Accepted" : "Application Rejected";
  return `<div style="display:flex;align-items:center;gap:12px;background:${bg};border:1px solid ${border};border-radius:8px;padding:16px 20px;margin-bottom:24px;">
    <span style="font-size:20px;font-weight:800;color:${color};">${icon}</span>
    <span style="font-size:15px;font-weight:700;color:${color};">${label}</span>
  </div>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
  const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
  const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!RESEND_API_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return new Response(JSON.stringify({ error: "Missing environment variables" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const payload: NotificationPayload = await req.json();
  const { type, applicationId } = payload;

  // Fetch full application details
  const { data: application, error: appError } = await supabase
    .from("applications")
    .select(`
      id,
      status,
      cover_letter,
      professional_id,
      job_id,
      job_posts (
        id,
        title,
        department,
        shift_date,
        shift_start_time,
        shift_end_time,
        compensation,
        hospital_id,
        hospital_profiles (
          hospital_name,
          city,
          state,
          address,
          user_id
        )
      ),
      professional_profiles (
        id,
        specialization,
        experience_years,
        user_id
      )
    `)
    .eq("id", applicationId)
    .single();

  if (appError || !application) {
    return new Response(JSON.stringify({ error: "Application not found", details: appError }), {
      status: 404,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const job = application.job_posts as any;
  const hospital = job?.hospital_profiles as any;
  const professional = application.professional_profiles as any;

  const [{ data: professionalProfile }, { data: hospitalProfile }] = await Promise.all([
    supabase.from("profiles").select("full_name, email").eq("id", professional?.user_id).single(),
    supabase.from("profiles").select("full_name, email").eq("id", hospital?.user_id).single(),
  ]);

  const sendEmail = async (to: string, subject: string, html: string) => {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: "MediBricks <onboarding@resend.dev>", to: [to], subject, html }),
    });
    return res.json();
  };

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  const formatTime = (t: string) => t?.slice(0, 5) ?? "—";

  const results: any[] = [];

  // ─── Email 1: Application status changed (to professional) ─────────────────
  if (type === "application_status_changed") {
    const isAccepted = application.status === "accepted";
    const subject = isAccepted
      ? `🎉 Congratulations! Your application for ${job?.title} was accepted`
      : `Update on your ${job?.title} application`;

    const location = [hospital?.city, hospital?.state].filter(Boolean).join(", ");

    const positionRows =
      infoRow("Position", job?.title ?? "—") +
      infoRow("Hospital", hospital?.hospital_name ?? "—") +
      infoRow("Location", location || "—") +
      infoRow("Department", job?.department ?? "—") +
      infoRow("Shift Date", job?.shift_date ? formatDate(job.shift_date) : "—") +
      infoRow("Shift Time", `${formatTime(job?.shift_start_time)} – ${formatTime(job?.shift_end_time)}`) +
      (job?.compensation ? infoRow("Compensation", `₹${job.compensation}/hour`) : "");

    const greeting = `<p style="font-size:16px;color:#0f172a;margin:0 0 8px;font-weight:600;">Dear ${professionalProfile?.full_name ?? "Healthcare Professional"},</p>`;

    const message = isAccepted
      ? `<p style="font-size:14px;color:#475569;line-height:1.7;margin:0 0 24px;">
          We're thrilled to let you know that <strong style="color:#0f172a;">${hospital?.hospital_name}</strong> has reviewed your application and decided to move forward with you for the shift below. The hospital team will reach out to you directly to confirm the final schedule and any on-boarding requirements.
        </p>`
      : `<p style="font-size:14px;color:#475569;line-height:1.7;margin:0 0 24px;">
          Thank you for your interest in this opportunity. After careful consideration, <strong style="color:#0f172a;">${hospital?.hospital_name}</strong> has decided not to proceed with your application at this time. We encourage you to explore the many other open shifts on MediBricks — the right opportunity is waiting for you.
        </p>`;

    const nextSteps = isAccepted
      ? `<div style="background:#eff6ff;border-left:4px solid #2563eb;border-radius:0 8px 8px 0;padding:16px 20px;margin-bottom:24px;">
          <p style="margin:0;font-size:13px;font-weight:700;color:#1e40af;margin-bottom:6px;">Next Steps</p>
          <p style="margin:0;font-size:13px;color:#1e40af;line-height:1.6;">The hospital will contact you soon. You can also log in to your MediBricks dashboard to view the full shift details and the hospital's contact information.</p>
        </div>`
      : "";

    const body = `
      ${greeting}
      ${message}
      ${statusBadge(isAccepted)}
      ${sectionBox("Shift Details", positionRows)}
      ${nextSteps}
      ${ctaButton(`${APP_URL}/dashboard`, "View My Applications")}
    `;

    const html = emailShell(body);

    if (professionalProfile?.email) {
      const result = await sendEmail(professionalProfile.email, subject, html);
      results.push({ to: "professional", email: professionalProfile.email, result });
    }
  }

  // ─── Email 2: New application (to hospital) ────────────────────────────────
  if (type === "new_application") {
    const professionalName = professionalProfile?.full_name ?? "A Healthcare Professional";
    const subject = `New application received for ${job?.title} — ${professionalName}`;

    const positionRows =
      infoRow("Position", job?.title ?? "—") +
      infoRow("Department", job?.department ?? "—") +
      infoRow("Shift Date", job?.shift_date ? formatDate(job.shift_date) : "—") +
      infoRow("Shift Time", `${formatTime(job?.shift_start_time)} – ${formatTime(job?.shift_end_time)}`);

    const applicantRows =
      infoRow("Name", professionalName) +
      infoRow("Specialization", professional?.specialization ?? "—") +
      (professional?.experience_years ? infoRow("Experience", `${professional.experience_years} years`) : "");

    const coverLetterBlock = application.cover_letter
      ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:20px 24px;margin-bottom:24px;">
          <p style="margin:0 0 10px;font-size:11px;font-weight:700;color:#64748b;letter-spacing:1px;text-transform:uppercase;">Cover Letter</p>
          <p style="margin:0;font-size:14px;color:#334155;line-height:1.8;font-style:italic;">"${application.cover_letter}"</p>
        </div>`
      : "";

    const body = `
      <p style="font-size:16px;color:#0f172a;margin:0 0 8px;font-weight:600;">Dear ${hospitalProfile?.full_name ?? hospital?.hospital_name ?? "Team"},</p>
      <p style="font-size:14px;color:#475569;line-height:1.7;margin:0 0 24px;">
        A healthcare professional has submitted an application for one of your open shifts on <strong style="color:#0f172a;">MediBricks</strong>. Please review the details below and respond at your earliest convenience.
      </p>
      ${sectionBox("Shift Details", positionRows)}
      ${sectionBox("Applicant Profile", applicantRows)}
      ${coverLetterBlock}
      <div style="background:#eff6ff;border-left:4px solid #2563eb;border-radius:0 8px 8px 0;padding:16px 20px;margin-bottom:24px;">
        <p style="margin:0;font-size:13px;font-weight:700;color:#1e40af;margin-bottom:6px;">Action Required</p>
        <p style="margin:0;font-size:13px;color:#1e40af;line-height:1.6;">Log in to your MediBricks dashboard to view the full applicant profile and accept or reject this application.</p>
      </div>
      ${ctaButton(`${APP_URL}/dashboard`, "Review Application")}
    `;

    const html = emailShell(body);

    if (hospitalProfile?.email) {
      const result = await sendEmail(hospitalProfile.email, subject, html);
      results.push({ to: "hospital", email: hospitalProfile.email, result });
    }
  }

  return new Response(JSON.stringify({ success: true, results }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
