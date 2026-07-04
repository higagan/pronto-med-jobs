/**
 * Shared helpers for the Edge-runtime SEO renderers.
 *
 * Design constraints (learned the hard way — the Node versions bundled
 * dist/** and cold-started into 500s):
 *  - No fs: index.html is fetched from the deployment's own static CDN.
 *  - No supabase-js: plain PostgREST fetch keeps the isolate tiny.
 *  - Every failure path returns the plain SPA shell — never a 500.
 */

export interface HeadMeta {
  title: string;
  description: string;
  canonical: string;
  ogImage?: string;
  jsonLd?: object | object[];
}

const DEFAULT_OG_IMAGE = "https://medibrick.com/favicon.png";

export function escapeAttr(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildHeadTags({ title, description, canonical, ogImage, jsonLd }: HeadMeta): string {
  const image = ogImage || DEFAULT_OG_IMAGE;
  const jsonLdBlocks = jsonLd
    ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd])
        .map((b) => `  <script type="application/ld+json">${JSON.stringify(b)}</script>`)
        .join("\n")
    : "";

  return `  <title>${escapeAttr(title)}</title>
  <meta name="description" content="${escapeAttr(description)}" />
  <link rel="canonical" href="${escapeAttr(canonical)}" />
  <meta property="og:title" content="${escapeAttr(title)}" />
  <meta property="og:description" content="${escapeAttr(description)}" />
  <meta property="og:url" content="${escapeAttr(canonical)}" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${escapeAttr(image)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeAttr(title)}" />
  <meta name="twitter:description" content="${escapeAttr(description)}" />
  <meta name="twitter:image" content="${escapeAttr(image)}" />
${jsonLdBlocks}`;
}

/** Replace SEO tags in <head>, preserving Vite's script/link asset tags. */
export function injectHead(html: string, meta: HeadMeta): string {
  const newTags = buildHeadTags(meta);
  return html.replace(
    /(<head[^>]*>)([\s\S]*?)(<\/head>)/i,
    (_, openTag, body: string, closeTag) => {
      const cleaned = body
        .replace(/<title[^>]*>[\s\S]*?<\/title>/gi, "")
        .replace(/<meta\s[^>]*name=["']description["'][^>]*\/?>/gi, "")
        .replace(/<link\s[^>]*rel=["']canonical["'][^>]*\/?>/gi, "")
        .replace(/<meta\s[^>]*property=["']og:[^"']*["'][^>]*\/?>/gi, "")
        .replace(/<meta\s[^>]*name=["']twitter:[^"']*["'][^>]*\/?>/gi, "")
        .replace(/<script\s[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, "");
      return `${openTag}\n${newTags}\n${cleaned}${closeTag}`;
    }
  );
}

/**
 * Inline a data snapshot so the SPA paints without waiting for its first
 * Supabase round trip. </script> in payloads is neutralized.
 */
export function injectSnapshot(html: string, globalName: string, payload: unknown): string {
  const json = JSON.stringify(payload).replace(/<\/script>/gi, "<\\/script>");
  const tag = `<script>window.${globalName}=${json};</script>`;
  return html.replace(/<\/head>/i, `${tag}\n</head>`);
}

/** Last-resort shell if even the static index.html fetch fails. */
const FALLBACK_INDEX_HTML = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>MediBrick</title></head>
<body><div id="root"><p style="font-family:system-ui;padding:2rem;text-align:center">Loading MediBrick…</p></div></body>
</html>`;

let cachedIndexHtml: string | null = null;

/** Fetch the SPA shell from this deployment's static CDN (cached per isolate). */
export async function fetchIndexHtml(requestUrl: string): Promise<string> {
  if (cachedIndexHtml) return cachedIndexHtml;
  try {
    const res = await fetch(new URL("/index.html", requestUrl).toString());
    if (res.ok) {
      const html = await res.text();
      // Only cache real shells, not error pages that happen to return 200.
      if (html.includes("<div id=\"root\"")) {
        cachedIndexHtml = html;
        return html;
      }
      return html;
    }
  } catch {
    /* fall through */
  }
  return FALLBACK_INDEX_HTML;
}

/** Original path: rewrite query param first, then Vercel headers, then URL. */
export function resolveOriginalPath(req: Request, fallback: string): string {
  const url = new URL(req.url);
  const fromQuery = url.searchParams.get("path");
  const fromHeader =
    req.headers.get("x-vercel-original-url") || req.headers.get("x-invoke-path");
  const raw = fromQuery || fromHeader || fallback;
  const pathname = new URL(raw, "https://medibrick.com").pathname;
  return pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

// ── Tiny PostgREST client (no supabase-js in the isolate) ────────────────

function supabaseEnv(): { url: string; key: string } | null {
  const url =
    process.env.SUPABASE_URL?.trim() ||
    process.env.VITE_SUPABASE_URL?.trim() ||
    (process.env.SUPABASE_PROJECT_ID || process.env.VITE_SUPABASE_PROJECT_ID
      ? `https://${(process.env.SUPABASE_PROJECT_ID || process.env.VITE_SUPABASE_PROJECT_ID)!.trim()}.supabase.co`
      : null);
  const key =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim() ||
    null;
  if (!url || !key) return null;
  return { url, key };
}

export async function restSelect<T>(pathAndQuery: string): Promise<T | null> {
  const env = supabaseEnv();
  if (!env) return null;
  try {
    const res = await fetch(`${env.url}/rest/v1/${pathAndQuery}`, {
      headers: { apikey: env.key, Authorization: `Bearer ${env.key}` },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function restRpc<T>(fn: string, args: Record<string, unknown>): Promise<T | null> {
  const env = supabaseEnv();
  if (!env) return null;
  try {
    const res = await fetch(`${env.url}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: {
        apikey: env.key,
        Authorization: `Bearer ${env.key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function htmlResponse(html: string, status = 200, cacheSeconds = 300): Response {
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": `public, s-maxage=${cacheSeconds}, stale-while-revalidate=86400`,
    },
  });
}
