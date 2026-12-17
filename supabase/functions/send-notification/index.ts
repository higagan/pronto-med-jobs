import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface NotificationPayload {
  type:
    | "application_status_changed"
    | "new_application"
    | "shift_status_changed"
    | "verification_decision";
  applicationId?: string;
  jobId?: string;
  profileId?: string;
}

const APP_URL = (Deno.env.get("APP_URL") || "https://medibrick.com").replace(/\/$/, "");

// The domain must be verified in Resend. Their shared onboarding@resend.dev
// sender only delivers to the Resend account owner, so never fall back to it.
const FROM_EMAIL = Deno.env.get("RESEND_FROM_EMAIL") || "MediBrick <notifications@medibrick.com>";

// ── Brand colors (exact match from index.css) ─────────────────────────────────
const brand = {
  primary: "#1E3A8A",        // hsl(224 76% 33%) — Deep Indigo
  primaryDark: "#162d6e",    // hsl(224 76% 25%) — darker shade
  secondary: "#3db87a",      // hsl(152 44% 49%) — Sage Green
  accent: "#FFC300",         // hsl(45 100% 51%) — Warm Gold
  heart: "#E63946",          // Medical red (logo heart)
  foreground: "#0f172a",     // hsl(222 47% 11%)
  muted: "#64748b",          // muted foreground
  border: "#e2e8f0",         // hsl(220 13% 90%)
  bgPage: "#f0f4f8",         // email page background
  bgCard: "#ffffff",
  bgSection: "#f8fafc",
};

// ── Logo as inline SVG (matches MediBrickLogo.tsx exactly) ─────────────────
const logoSVG = `
<table cellpadding="0" cellspacing="0" role="presentation" style="margin:0 auto 4px;">
  <tr>
    <td style="vertical-align:middle;padding-right:6px;">
      <svg width="36" height="32" viewBox="0 0 32 28" xmlns="http://www.w3.org/2000/svg">
        <!-- Heart -->
        <path d="M11,23 C11,23 3,16 3,9.5 C3,4.5 6.5,1 11,1 C12.8,1 14,1.8 14.5,3.2 C15,1.8 16.2,1 18,1 C22.5,1 26,4.5 26,9.5 C26,16 18,23 18,23 C17,24 15,25.5 14.5,25.5 C14,25.5 12,24 11,23 Z" fill="${brand.heart}"/>
        <!-- M letter -->
        <path d="M10,18 L10,8 L14.5,14 L19,8 L19,18" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <!-- ECG line -->
        <path d="M19,18 L20,18 L21,16 L22,18 L23,16 L24,18 L25,17 L26,18 L27,16 L28,18 L29,17 L30,18 L31,18" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </svg>
    </td>
    <td style="vertical-align:middle;">
      <span style="font-family:'Montserrat',Arial,sans-serif;font-size:26px;font-weight:800;color:#FFFFFF;letter-spacing:-0.5px;">ediBrick</span>
    </td>
  </tr>
</table>
`;

// ── ECG accent line (brand signature) ────────────────────────────────────────
const ecgAccentLine = `
<svg width="200" height="10" viewBox="0 0 200 10" xmlns="http://www.w3.org/2000/svg" style="display:block;margin:0 auto 0;">
  <path d="M0,5 L20,5 L30,2 L50,5 L70,2 L90,5 L110,3 L130,5 L150,2 L170,5 L180,3 L200,5"
    stroke="${brand.accent}" stroke-width="2.5" stroke-linecap="round" fill="none"/>
</svg>
`;

// ── Email shell ───────────────────────────────────────────────────────────────
function emailShell(bodyContent: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>MediBrick</title>
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@700;800&display=swap" rel="stylesheet"/>
</head>
<body style="margin:0;padding:0;background-color:${brand.bgPage};font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:${brand.bgPage};padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" role="presentation" style="max-width:600px;width:100%;">

          <!-- ══ HEADER ══ -->
          <tr>
            <td style="background:linear-gradient(135deg,${brand.primary} 0%,${brand.primaryDark} 100%);border-radius:14px 14px 0 0;padding:30px 40px 20px;text-align:center;">
              ${logoSVG}
              ${ecgAccentLine}
              <p style="margin:10px 0 0;color:rgba(255,255,255,0.6);font-size:11px;letter-spacing:1.5px;text-transform:uppercase;font-family:'Helvetica Neue',Arial,sans-serif;">Healthcare Staffing Platform</p>
            </td>
          </tr>

          <!-- ══ GOLD ACCENT BAR ══ -->
          <tr>
            <td style="background:${brand.accent};height:4px;line-height:4px;font-size:0;">&nbsp;</td>
          </tr>

          <!-- ══ BODY ══ -->
          <tr>
            <td style="background:${brand.bgCard};padding:40px;border-left:1px solid ${brand.border};border-right:1px solid ${brand.border};">
              ${bodyContent}
            </td>
          </tr>

          <!-- ══ FOOTER ══ -->
          <tr>
            <td style="background:${brand.primary};border-radius:0 0 14px 14px;padding:24px 40px;text-align:center;">
              <p style="margin:0;color:rgba(255,255,255,0.5);font-size:11px;letter-spacing:1px;text-transform:uppercase;font-family:'Helvetica Neue',Arial,sans-serif;">© ${new Date().getFullYear()} MediBrick · Healthcare Staffing Platform</p>
              <p style="margin:8px 0 0;color:rgba(255,255,255,0.3);font-size:11px;font-family:'Helvetica Neue',Arial,sans-serif;">This is an automated notification. Please do not reply to this email.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
/** Names, notes and titles are typed by users — never put them in HTML as is. */
function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Label and value are plain text; both are escaped here. */
function infoRow(label: string, value: string): string {
  return `<tr>
    <td style="padding:9px 0;border-bottom:1px solid ${brand.border};">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td width="38%" style="color:${brand.muted};font-size:12px;font-weight:600;letter-spacing:0.3px;text-transform:uppercase;">${esc(label)}</td>
          <td style="color:${brand.foreground};font-size:14px;font-weight:700;">${esc(value)}</td>
        </tr>
      </table>
    </td>
  </tr>`;
}

function sectionBox(title: string, rows: string): string {
  return `<div style="background:${brand.bgSection};border:1px solid ${brand.border};border-radius:10px;padding:20px 24px;margin-bottom:24px;">
    <p style="margin:0 0 14px;font-size:10px;font-weight:800;color:${brand.muted};letter-spacing:1.5px;text-transform:uppercase;">${title}</p>
    <table width="100%" cellpadding="0" cellspacing="0">${rows}</table>
  </div>`;
}

function ctaButton(href: string, label: string): string {
  return `<div style="text-align:center;margin-top:32px;">
    <a href="${href}" style="display:inline-block;background:linear-gradient(135deg,${brand.primary},${brand.primaryDark});color:#ffffff;text-decoration:none;padding:14px 40px;border-radius:10px;font-size:14px;font-weight:800;letter-spacing:0.5px;font-family:'Helvetica Neue',Arial,sans-serif;">
      ${label} &rarr;
    </a>
  </div>`;
}

function statusBanner(good: boolean, label: string): string {
  const bg = good ? "#f0fdf4" : "#fff1f2";
  const border = good ? brand.secondary : "#fda4af";
  const color = good ? "#166534" : "#9f1239";
  const stripe = good ? brand.secondary : "#e63946";
  return `<div style="background:${bg};border:1px solid ${border};border-left:5px solid ${stripe};border-radius:0 10px 10px 0;padding:16px 20px;margin-bottom:24px;">
    <span style="font-size:15px;font-weight:800;color:${color};font-family:'Helvetica Neue',Arial,sans-serif;">${esc(label)}</span>
  </div>`;
}

/** Greeting + paragraph that opens every email. `html` must already be escaped. */
function intro(name: string, html: string): string {
  return `
    <p style="font-size:16px;color:${brand.foreground};margin:0 0 6px;font-weight:700;font-family:'Helvetica Neue',Arial,sans-serif;">Dear ${esc(name)},</p>
    <p style="font-size:14px;color:${brand.muted};line-height:1.8;margin:0 0 24px;">${html}</p>`;
}

const strong = (text: unknown) =>
  `<strong style="color:${brand.foreground};">${esc(text)}</strong>`;

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("en-IN", {
    weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "UTC",
  });
const formatTime = (t: string) => t?.slice(0, 5) ?? "—";

// ── What to send for each application state ───────────────────────────────────
type Email = { to: "professional" | "hospital"; subject: string; body: string };

function eventKey(app: any): string {
  if (app.status === "accepted") return app.confirmed_at ? "booked" : "offered";
  return app.status_reason || app.status;
}

function buildEmails(app: any, pro: any, hospitalUser: any): Email[] {
  const job = app.job_posts;
  const hospital = job.hospital_profiles;
  const professional = app.professional_profiles;
  const proName = pro?.full_name || "Healthcare Professional";
  const hospitalName = hospital.hospital_name || "The facility";
  const dashboard = `${APP_URL}/dashboard`;

  const shift = sectionBox(
    "Shift Details",
    infoRow("Position", job.title) +
      infoRow("Facility", hospitalName) +
      infoRow("Location", [hospital.address, hospital.city].filter(Boolean).join(", ") || "—") +
      infoRow("Shift Date", formatDate(job.shift_date)) +
      infoRow("Shift Time", `${formatTime(job.shift_start_time)} – ${formatTime(job.shift_end_time)}`) +
      (job.compensation ? infoRow("Pay", `₹${job.compensation}/hour`) : ""),
  );

  const toPro = (subject: string, text: string, good: boolean, banner: string, cta: string, extra = ""): Email => ({
    to: "professional",
    subject,
    body: intro(proName, text) + statusBanner(good, banner) + shift + extra + ctaButton(dashboard, cta),
  });
  const toHospital = (subject: string, text: string, extra: string, cta: string): Email => ({
    to: "hospital",
    subject,
    body: intro(hospitalName, text) + shift + extra + ctaButton(dashboard, cta),
  });
  const contact = (title: string, name: string, phone?: string | null, email?: string | null) =>
    sectionBox(
      title,
      infoRow("Name", name) + (phone ? infoRow("Phone", phone) : "") + (email ? infoRow("Email", email) : ""),
    );

  switch (eventKey(app)) {
    case "pending":
      return [
        toHospital(
          `New application: ${job.title} · ${proName}`,
          `${strong(proName)} has applied for your shift. Review their profile and accept or reject the application.`,
          sectionBox(
            "Applicant",
            infoRow("Name", proName) +
              infoRow("Specialization", professional.specialization ?? "—") +
              (professional.experience_years ? infoRow("Experience", `${professional.experience_years} years`) : "") +
              infoRow("Credentials", professional.verification_status === "verified" ? "Verified by MediBrick" : "Not verified yet"),
          ) + (app.cover_letter ? sectionBox("Cover Letter", infoRow("Note", app.cover_letter)) : ""),
          "Review Application",
        ),
      ];
    case "offered":
      return [
        toPro(
          `Please confirm: ${job.title} at ${hospitalName}`,
          `${strong(hospitalName)} has offered you this shift. It isn't booked until you confirm it on your dashboard.`,
          true, "You have an offer", "Confirm Shift",
        ),
      ];
    case "booked":
      return [
        toPro(
          `Booked: ${job.title} at ${hospitalName}`,
          `Your shift at ${strong(hospitalName)} is confirmed. Contact them for reporting instructions.`,
          true, "Shift confirmed", "View Booking",
          contact("Facility Contact", hospitalName, hospital.phone || hospitalUser?.phone, hospitalUser?.email),
        ),
        toHospital(
          `Shift filled: ${job.title} · ${proName}`,
          `${strong(proName)} has confirmed. The shift is now filled. Contact them to share reporting instructions.`,
          contact("Professional Contact", proName, pro?.phone, pro?.email),
          "View Booking",
        ),
      ];
    case "offer_declined":
      return [
        toHospital(
          `Offer declined: ${job.title}`,
          `${strong(proName)} declined your offer. The shift is still open, so you can accept someone else.`,
          "", "Review Applicants",
        ),
      ];
    case "cancelled_by_professional":
      return [
        toHospital(
          `Booking cancelled: ${job.title}`,
          `${strong(proName)} can no longer work this shift. It is open again, and you can accept another applicant.`,
          "", "Find a Replacement",
        ),
      ];
    case "withdrawn":
      return [
        toHospital(
          `Application withdrawn: ${job.title}`,
          `${strong(proName)} has withdrawn their application.`,
          "", "View Applicants",
        ),
      ];
    case "cancelled_by_hospital":
      return [
        toPro(
          `Booking cancelled: ${job.title} at ${hospitalName}`,
          `${strong(hospitalName)} has cancelled this booking. Please don't travel to the shift.`,
          false, "Booking cancelled", "Browse Other Shifts",
        ),
      ];
    case "offer_withdrawn":
      return [
        toPro(
          `Offer withdrawn: ${job.title}`,
          `${strong(hospitalName)} has withdrawn its offer for this shift.`,
          false, "Offer withdrawn", "Browse Other Shifts",
        ),
      ];
    case "shift_filled":
      return [
        toPro(
          `Shift filled: ${job.title}`,
          `This shift at ${strong(hospitalName)} has been filled. Thank you for applying.`,
          false, "Shift filled", "Browse Other Shifts",
        ),
      ];
    case "shift_closed":
      return [
        toPro(
          `Shift closed: ${job.title}`,
          `${strong(hospitalName)} has closed this shift and is no longer taking applications.`,
          false, "Shift closed", "Browse Other Shifts",
        ),
      ];
    case "rejected":
      return [
        toPro(
          `Update on your application: ${job.title}`,
          `${strong(hospitalName)} has decided not to go ahead with your application. Other shifts are open on MediBrick.`,
          false, "Not selected", "Browse Other Shifts",
        ),
      ];
    default:
      return [];
  }
}

// ── Main handler ──────────────────────────────────────────────────────────────
const APPLICATION_SELECT = `
  id, status, status_reason, confirmed_at, notified_event, cover_letter, job_id,
  job_posts!inner (
    id, title, shift_date, shift_start_time, shift_end_time, compensation,
    hospital_profiles!inner ( hospital_name, city, address, phone, user_id )
  ),
  professional_profiles!inner ( id, specialization, experience_years, verification_status, user_id )
`;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!RESEND_API_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return json({ error: "Missing environment variables" }, 500);
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // This function uses the service role, so it checks the caller itself.
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
    const { data: auth } = await supabase.auth.getUser(token);
    const callerId = auth?.user?.id;
    if (!callerId) return json({ error: "Sign in required" }, 401);

    const { type, applicationId, jobId, profileId }: NotificationPayload = await req.json();

    /** Send one email and log the outcome. Returns whether Resend accepted it. */
    const deliver = async (
      notificationType: string,
      to: string | null | undefined,
      subject: string,
      body: string,
      forApplication?: string,
    ): Promise<boolean> => {
      let ok = false;
      let problem: string | null = null;
      if (!to) {
        problem = "Recipient has no email address";
      } else {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from: FROM_EMAIL,
            to: [to],
            subject: subject.replace(/[\r\n]+/g, " "),
            html: emailShell(body),
          }),
        });
        ok = res.ok;
        if (!ok) problem = await res.text();
      }
      await supabase.from("notification_delivery_log").insert({
        notification_type: notificationType,
        application_id: forApplication ?? null,
        recipient: to || null,
        status: ok ? "success" : "failed",
        error_message: problem,
      });
      return ok;
    };

    // ── Verification decision → professional (admins only) ───────────────────
    if (type === "verification_decision") {
      const { data: adminRole } = await supabase
        .from("user_roles").select("role").eq("user_id", callerId).eq("role", "admin").maybeSingle();
      if (!adminRole) return json({ error: "Admin access required" }, 403);

      const { data: prof } = await supabase
        .from("professional_profiles")
        .select("id, user_id, verification_status, verification_notes")
        .eq("id", profileId ?? "")
        .maybeSingle();
      if (!prof) return json({ error: "Profile not found" }, 404);

      const { data: person } = await supabase
        .from("profiles").select("full_name, email").eq("id", prof.user_id).maybeSingle();

      const verified = prof.verification_status === "verified";
      const body =
        intro(
          person?.full_name || "Healthcare Professional",
          verified
            ? `Your credentials have been reviewed and ${strong("verified")}. Hospitals now see a verified badge on your applications.`
            : `We reviewed your credentials but couldn't verify them this time.${
                prof.verification_notes ? ` Reviewer note: ${strong(prof.verification_notes)}.` : ""
              } You can fix the issue and resubmit from your dashboard.`,
        ) + ctaButton(`${APP_URL}/${verified ? "jobs" : "dashboard"}`, verified ? "Browse Shifts" : "Fix & Resubmit");

      const sent = await deliver(
        "verification_decision",
        person?.email,
        verified ? "You're verified on MediBrick" : "Update on your MediBrick verification",
        body,
      );
      return json({ success: sent });
    }

    // ── Application emails ───────────────────────────────────────────────────
    // The email always follows the application's current state in the database,
    // never what the caller claims happened.
    const sendForApplication = async (app: any): Promise<number> => {
      const key = eventKey(app);
      if (app.notified_event === key) return 0;

      // Claim the event first so two simultaneous calls can't both send it.
      const claim = supabase
        .from("applications").update({ notified_event: key }).eq("id", app.id);
      const { data: claimed } = await (app.notified_event === null
        ? claim.is("notified_event", null)
        : claim.eq("notified_event", app.notified_event)
      ).select("id");
      if (!claimed?.length) return 0;

      const proId = app.professional_profiles.user_id;
      const hospitalId = app.job_posts.hospital_profiles.user_id;
      const { data: people } = await supabase
        .from("profiles").select("id, full_name, email, phone").in("id", [proId, hospitalId]);
      const pro = people?.find((p: any) => p.id === proId);
      const hospitalUser = people?.find((p: any) => p.id === hospitalId);

      let sent = 0;
      for (const email of buildEmails(app, pro, hospitalUser)) {
        const to = email.to === "professional" ? pro?.email : hospitalUser?.email;
        if (await deliver(key, to, email.subject, email.body, app.id)) sent += 1;
      }
      return sent;
    };

    /** Everyone turned away because this shift was filled or closed. */
    const sendForTurnedAway = async (forJobId: string): Promise<number> => {
      const { data: others, error } = await supabase
        .from("applications")
        .select(APPLICATION_SELECT)
        .eq("job_id", forJobId)
        .eq("status", "rejected")
        .in("status_reason", ["shift_filled", "shift_closed"]);
      if (error) throw error;
      let sent = 0;
      for (const other of others ?? []) sent += await sendForApplication(other);
      return sent;
    };

    if (type === "shift_status_changed") {
      const { data: job } = await supabase
        .from("job_posts").select("id, hospital_profiles!inner ( user_id )").eq("id", jobId ?? "").maybeSingle();
      if (!job || (job.hospital_profiles as any).user_id !== callerId) {
        return json({ error: "Shift not found" }, 404);
      }
      return json({ success: true, sent: await sendForTurnedAway(job.id) });
    }

    if (type === "new_application" || type === "application_status_changed") {
      const { data: app } = await supabase
        .from("applications").select(APPLICATION_SELECT).eq("id", applicationId ?? "").maybeSingle();
      const parties = app && [
        (app.professional_profiles as any).user_id,
        (app.job_posts as any).hospital_profiles.user_id,
      ];
      if (!app || !parties.includes(callerId)) return json({ error: "Application not found" }, 404);

      let sent = await sendForApplication(app);
      if (eventKey(app) === "booked") sent += await sendForTurnedAway(app.job_id);
      return json({ success: true, sent });
    }

    return json({ error: "Unknown notification type" }, 400);
  } catch (err) {
    console.error("[send-notification] unhandled error:", err);
    return json({ error: "Internal server error" }, 500);
  }
});
