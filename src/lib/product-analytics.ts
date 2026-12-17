import { track as vercelTrack } from "@vercel/analytics";

type EventProps = Record<string, string | number | boolean | null | undefined>;

/** Lightweight usage events, sent to Vercel Analytics only. Nothing is stored in our database. */
export function track(eventName: string, properties: EventProps = {}) {
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (value !== undefined && value !== null) clean[key] = value;
  }
  vercelTrack(eventName, clean);
}
