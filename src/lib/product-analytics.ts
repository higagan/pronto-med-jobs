import { track as vercelTrack } from "@vercel/analytics";
import { supabase } from "@/integrations/supabase/client";

type EventProps = Record<string, string | number | boolean | null | undefined>;

let sessionId: string | null = null;

function getSessionId(): string {
  if (!sessionId) {
    sessionId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
  return sessionId;
}

/** Mirror events to Vercel Analytics + product_events table for founder dashboard. */
export function trackProductEvent(eventName: string, properties?: EventProps) {
  const clean: Record<string, string | number | boolean> = {};
  if (properties) {
    for (const [k, v] of Object.entries(properties)) {
      if (v !== undefined && v !== null) clean[k] = v;
    }
  }

  vercelTrack(eventName, clean);

  const payload = JSON.stringify({
    event_name: eventName,
    properties: clean,
    session_id: getSessionId(),
  });

  void (async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }
      await fetch("/api/product-events", {
        method: "POST",
        headers,
        body: payload,
        keepalive: true,
      });
    } catch {
      // Non-blocking — Vercel Analytics still captured
    }
  })();
}

/** Drop-in alias for existing track() calls. */
export const track = trackProductEvent;
