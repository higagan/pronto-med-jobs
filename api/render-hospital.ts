/**
 * Edge SEO renderer for /hospitals/:slug — same fail-open contract as
 * /api/render: any error returns the plain SPA shell, never a 500.
 */
import {
  fetchIndexHtml,
  htmlResponse,
  injectHead,
  resolveOriginalPath,
  restRpc,
  type HeadMeta,
} from "./_lib/edge-seo.js";
import { buildHospitalSEO } from "../src/lib/hospital-seo.js";
import { parseHospitalProfilePayload } from "../src/lib/hospital-types.js";

export const config = { runtime: "edge" };

export default async function handler(req: Request): Promise<Response> {
  const shell = await fetchIndexHtml(req.url);

  try {
    const url = new URL(req.url);
    const fromQuery = url.searchParams.get("slug");
    const path = resolveOriginalPath(req, "/hospitals");
    const fromPath = path.match(/^\/hospitals\/([^/]+)$/)?.[1];
    const slug = fromQuery || (fromPath ? decodeURIComponent(fromPath) : null);

    if (!slug) return htmlResponse(shell, 200, 60);

    const raw = await restRpc<Record<string, unknown>>("get_hospital_public_profile", {
      p_slug: slug,
    });
    if (!raw) return htmlResponse(shell, 404, 60);

    const payload = parseHospitalProfilePayload(raw);
    if (!payload?.profile) return htmlResponse(shell, 404, 60);

    const { profile: hospital, openJobs: jobs, reviews, stats } = payload;
    const seo = buildHospitalSEO(hospital, { ...stats, openJobs: jobs.length }, reviews);
    const meta: HeadMeta = {
      title: seo.title,
      description: seo.description,
      canonical: `https://medibrick.com${seo.path}`,
      ogImage: seo.ogImage,
      jsonLd: seo.jsonLd,
    };
    return htmlResponse(injectHead(shell, meta), 200, 300);
  } catch (err) {
    console.error("[render-hospital:edge] fail-open:", err);
    return htmlResponse(shell, 200, 60);
  }
}
