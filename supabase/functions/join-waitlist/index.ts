import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json();
    const {
      email,
      latitude,
      longitude,
      user_agent,
      referrer,
      utm_source,
      utm_medium,
      utm_campaign,
      screen_width,
      screen_height,
      timezone,
      language,
      device_type,
    } = body;

    // Get IP address from request headers
    const ip_address = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() 
      || req.headers.get("cf-connecting-ip") 
      || req.headers.get("x-real-ip")
      || "unknown";

    let city: string | null = null;
    let country: string | null = null;

    // Priority 1: Reverse geocode GPS coordinates (most accurate)
    if (latitude && longitude) {
      try {
        const geoRes = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
        );
        const geoData = await geoRes.json();
        city = geoData.city || geoData.locality || null;
        country = geoData.countryName || null;
        console.log("GPS Reverse geocode result:", { city, country, raw: geoData });
      } catch (geoErr) {
        console.error("GPS reverse geocode failed:", geoErr);
      }
    }

    // Priority 2: Fall back to IP geolocation if GPS didn't work
    if (!city && !country && ip_address && ip_address !== "unknown") {
      try {
        const geoRes = await fetch(`http://ip-api.com/json/${ip_address}?fields=status,city,country`);
        const geoData = await geoRes.json();
        if (geoData.status === "success") {
          city = geoData.city || null;
          country = geoData.country || null;
        }
        console.log("IP Geolocation fallback result:", geoData);
      } catch (geoErr) {
        console.error("IP geolocation failed:", geoErr);
      }
    }

    // Validate email
    if (!email || !email.includes("@")) {
      return new Response(
        JSON.stringify({ error: "Valid email required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Insert into waitlist
    const { data, error } = await supabase.from("waitlist").insert({
      email: email.trim().toLowerCase(),
      ip_address,
      latitude,
      longitude,
      city,
      country,
      user_agent,
      referrer,
      utm_source,
      utm_medium,
      utm_campaign,
      screen_width,
      screen_height,
      timezone,
      language,
      device_type,
    }).select();

    if (error) {
      if (error.code === "23505") {
        return new Response(
          JSON.stringify({ error: "duplicate", message: "Email already registered" }),
          { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw error;
    }

    return new Response(
      JSON.stringify({ success: true, data }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    console.error("Waitlist error:", err);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
