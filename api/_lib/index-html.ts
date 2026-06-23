import { readFileSync } from "fs";
import { join } from "path";
import type { VercelRequest } from "@vercel/node";

/** Last-resort shell when dist/index.html cannot be read from the function bundle. */
const FALLBACK_INDEX_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MediBrick</title>
</head>
<body>
  <div id="root"><p style="font-family:system-ui;padding:2rem;text-align:center">Loading MediBrick…</p></div>
</body>
</html>`;

let cachedIndexHtml: string | null = null;

function readBundledIndexHtml(): string {
  return readFileSync(join(process.cwd(), "dist/index.html"), "utf8");
}

export function getIndexHtml(): string {
  if (cachedIndexHtml) return cachedIndexHtml;
  try {
    cachedIndexHtml = readBundledIndexHtml();
  } catch {
    cachedIndexHtml = FALLBACK_INDEX_HTML;
  }
  return cachedIndexHtml;
}

/** Prefer bundled HTML; fall back to fetching static /index.html from the same deployment. */
export async function resolveIndexHtml(req: VercelRequest): Promise<string> {
  if (cachedIndexHtml && cachedIndexHtml !== FALLBACK_INDEX_HTML) {
    return cachedIndexHtml;
  }
  try {
    const html = readBundledIndexHtml();
    cachedIndexHtml = html;
    return html;
  } catch {
    /* bundled file missing — fetch from static asset */
  }

  const host = (req.headers.host as string | undefined) || "medibrick.com";
  const proto = (req.headers["x-forwarded-proto"] as string | undefined) || "https";
  try {
    const res = await fetch(`${proto}://${host}/index.html`);
    if (res.ok) {
      const html = await res.text();
      cachedIndexHtml = html;
      return html;
    }
  } catch {
    /* network fetch failed */
  }

  return FALLBACK_INDEX_HTML;
}

/** Resolve the original request path after Vercel rewrites /jobs → /api/render. */
export function resolveRequestPath(req: VercelRequest, fallback: string): string {
  const header =
    (req.headers["x-vercel-original-url"] as string | undefined) ||
    (req.headers["x-invoke-path"] as string | undefined) ||
    req.url ||
    fallback;
  return normalizePath(header);
}

function normalizePath(url: string): string {
  const pathname = new URL(url, "https://medibrick.com").pathname;
  return pathname.length > 1 && pathname.endsWith("/")
    ? pathname.slice(0, -1)
    : pathname;
}
