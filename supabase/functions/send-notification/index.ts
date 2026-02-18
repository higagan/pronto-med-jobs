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
          address,
          user_id
        )
      ),
      professional_profiles (
        id,
        specialization,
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

  // Fetch professional's profile (name + email)
  const { data: professionalProfile } = await supabase
    .from("profiles")
    .select("full_name, email")
    .eq("id", professional?.user_id)
    .single();

  // Fetch hospital owner's profile (email)
  const { data: hospitalProfile } = await supabase
    .from("profiles")
    .select("full_name, email")
    .eq("id", hospital?.user_id)
    .single();

  const sendEmail = async (to: string, subject: string, html: string) => {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "MediBricks <onboarding@resend.dev>",
        to: [to],
        subject,
        html,
      }),
    });
    return res.json();
  };

  const results: any[] = [];

  if (type === "application_status_changed") {
    const status = application.status;
    const isAccepted = status === "accepted";
    const statusLabel = isAccepted ? "Accepted ✅" : "Rejected";
    const statusColor = isAccepted ? "#16a34a" : "#dc2626";

    const subject = isAccepted
      ? `🎉 Your application for ${job?.title} has been accepted!`
      : `Update on your application for ${job?.title}`;

    const shiftDate = job?.shift_date
      ? new Date(job.shift_date).toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })
      : "";

    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #f9fafb; padding: 24px; border-radius: 12px;">
        <div style="background: white; border-radius: 8px; padding: 32px; border: 1px solid #e5e7eb;">
          <h1 style="color: #111827; font-size: 24px; margin: 0 0 8px;">MediBricks</h1>
          <p style="color: #6b7280; margin: 0 0 24px;">Healthcare Staffing Platform</p>
          
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 0 0 24px;" />

          <h2 style="color: #111827; font-size: 20px; margin: 0 0 16px;">Application ${statusLabel}</h2>

          <p style="color: #374151; margin: 0 0 24px;">
            Dear ${professionalProfile?.full_name || "Healthcare Professional"},
          </p>

          ${isAccepted
            ? `<p style="color: #374151; margin: 0 0 24px;">
                Congratulations! <strong>${hospital?.hospital_name}</strong> has accepted your application for the following position.
                The hospital will be in touch with you directly to confirm your shift details.
              </p>`
            : `<p style="color: #374151; margin: 0 0 24px;">
                Thank you for your interest. After careful review, <strong>${hospital?.hospital_name}</strong> has decided not to move forward with your application for this position. We encourage you to keep applying to other opportunities.
              </p>`
          }

          <div style="background: #f3f4f6; border-radius: 8px; padding: 20px; margin: 0 0 24px;">
            <h3 style="color: #111827; font-size: 16px; margin: 0 0 12px;">Position Details</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="color: #6b7280; padding: 4px 0; width: 40%;">Role</td><td style="color: #111827; font-weight: 600;">${job?.title}</td></tr>
              <tr><td style="color: #6b7280; padding: 4px 0;">Hospital</td><td style="color: #111827; font-weight: 600;">${hospital?.hospital_name}</td></tr>
              <tr><td style="color: #6b7280; padding: 4px 0;">Location</td><td style="color: #111827; font-weight: 600;">${hospital?.city || ""}</td></tr>
              <tr><td style="color: #6b7280; padding: 4px 0;">Shift Date</td><td style="color: #111827; font-weight: 600;">${shiftDate}</td></tr>
              <tr><td style="color: #6b7280; padding: 4px 0;">Shift Time</td><td style="color: #111827; font-weight: 600;">${job?.shift_start_time?.slice(0, 5)} – ${job?.shift_end_time?.slice(0, 5)}</td></tr>
              ${job?.compensation ? `<tr><td style="color: #6b7280; padding: 4px 0;">Compensation</td><td style="color: #111827; font-weight: 600;">₹${job.compensation}/hour</td></tr>` : ""}
            </table>
          </div>

          <div style="background: ${isAccepted ? '#dcfce7' : '#fee2e2'}; border-radius: 8px; padding: 16px; margin: 0 0 24px; border-left: 4px solid ${statusColor};">
            <p style="color: ${statusColor}; font-weight: 600; margin: 0;">Status: ${statusLabel}</p>
          </div>

          <a href="https://id-preview--0470c19c-90a8-4f47-b96f-12e2c0ce5fd7.lovable.app/dashboard" style="display: inline-block; background: #2563eb; color: white; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600;">
            View My Applications
          </a>
        </div>
        <p style="color: #9ca3af; font-size: 12px; text-align: center; margin: 16px 0 0;">© 2025 MediBricks. Healthcare Staffing Platform.</p>
      </div>
    `;

    if (professionalProfile?.email) {
      const result = await sendEmail(professionalProfile.email, subject, html);
      results.push({ to: "professional", email: professionalProfile.email, result });
    }
  }

  if (type === "new_application") {
    const subject = `New application for ${job?.title} from ${professionalProfile?.full_name || "a professional"}`;

    const shiftDate = job?.shift_date
      ? new Date(job.shift_date).toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })
      : "";

    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #f9fafb; padding: 24px; border-radius: 12px;">
        <div style="background: white; border-radius: 8px; padding: 32px; border: 1px solid #e5e7eb;">
          <h1 style="color: #111827; font-size: 24px; margin: 0 0 8px;">MediBricks</h1>
          <p style="color: #6b7280; margin: 0 0 24px;">Healthcare Staffing Platform</p>

          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 0 0 24px;" />

          <h2 style="color: #111827; font-size: 20px; margin: 0 0 16px;">New Application Received</h2>

          <p style="color: #374151; margin: 0 0 24px;">
            Dear ${hospitalProfile?.full_name || hospital?.hospital_name},
          </p>

          <p style="color: #374151; margin: 0 0 24px;">
            <strong>${professionalProfile?.full_name || "A healthcare professional"}</strong> has applied for the following position at your facility.
          </p>

          <div style="background: #f3f4f6; border-radius: 8px; padding: 20px; margin: 0 0 24px;">
            <h3 style="color: #111827; font-size: 16px; margin: 0 0 12px;">Position Details</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="color: #6b7280; padding: 4px 0; width: 40%;">Role</td><td style="color: #111827; font-weight: 600;">${job?.title}</td></tr>
              <tr><td style="color: #6b7280; padding: 4px 0;">Department</td><td style="color: #111827; font-weight: 600;">${job?.department}</td></tr>
              <tr><td style="color: #6b7280; padding: 4px 0;">Shift Date</td><td style="color: #111827; font-weight: 600;">${shiftDate}</td></tr>
              <tr><td style="color: #6b7280; padding: 4px 0;">Shift Time</td><td style="color: #111827; font-weight: 600;">${job?.shift_start_time?.slice(0, 5)} – ${job?.shift_end_time?.slice(0, 5)}</td></tr>
            </table>
          </div>

          <div style="background: #f3f4f6; border-radius: 8px; padding: 20px; margin: 0 0 24px;">
            <h3 style="color: #111827; font-size: 16px; margin: 0 0 12px;">Applicant</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="color: #6b7280; padding: 4px 0; width: 40%;">Name</td><td style="color: #111827; font-weight: 600;">${professionalProfile?.full_name || "—"}</td></tr>
              <tr><td style="color: #6b7280; padding: 4px 0;">Specialization</td><td style="color: #111827; font-weight: 600;">${professional?.specialization || "—"}</td></tr>
            </table>
            ${application.cover_letter ? `<div style="margin-top: 12px;"><p style="color: #6b7280; margin: 0 0 4px; font-size: 14px;">Cover Letter:</p><p style="color: #374151; margin: 0; font-style: italic;">"${application.cover_letter}"</p></div>` : ""}
          </div>

          <a href="https://id-preview--0470c19c-90a8-4f47-b96f-12e2c0ce5fd7.lovable.app/dashboard" style="display: inline-block; background: #2563eb; color: white; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600;">
            Review Application
          </a>
        </div>
        <p style="color: #9ca3af; font-size: 12px; text-align: center; margin: 16px 0 0;">© 2025 MediBricks. Healthcare Staffing Platform.</p>
      </div>
    `;

    if (hospitalProfile?.email) {
      const result = await sendEmail(hospitalProfile.email, subject, html);
      results.push({ to: "hospital", email: hospitalProfile.email, result });
    }
  }

  return new Response(JSON.stringify({ success: true, results }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
