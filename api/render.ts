/**
 * Edge SEO renderer for /jobs and /jobs/:slug.
 *
 * V8 isolate (~0ms cold start) fetches the static SPA shell, injects
 * per-page meta + an inline shift snapshot, and lets the CDN cache the
 * result. Any failure serves the plain shell — this route must never 500.
 */
import {
  fetchIndexHtml,
  htmlResponse,
  injectHead,
  injectSnapshot,
  resolveOriginalPath,
  restSelect,
  type HeadMeta,
} from "./_lib/edge-seo.js";
import { buildJobDetailSEO, buildJobsListSEO } from "../src/lib/job-seo.js";
import { getLandingMeta } from "../src/lib/job-constants.js";
import { filterJobsByLanding, resolveLandingSlug } from "../src/lib/job-filters.js";
import {
  isPublishableMarketplaceJob,
  type PublicJobPost,
} from "../src/lib/job-types.js";

export const config = { runtime: "edge" };

const JOB_SELECT =
  "select=id,slug,title,department,description,shift_date,shift_start_time,shift_end_time,required_specialization,specialty,compensation,status,created_at,hospital_profiles(id,hospital_name,city,address,latitude,longitude,slug,is_verified)";

async function fetchOpenJobs(): Promise<PublicJobPost[]> {
  const rows = await restSelect<PublicJobPost[]>(
    `job_posts?${JOB_SELECT}&status=eq.open&is_seed_data=eq.false&order=created_at.desc`
  );
  return (rows ?? []).filter(isPublishableMarketplaceJob);
}

async function fetchJobBySlug(slug: string): Promise<PublicJobPost | null> {
  const rows = await restSelect<PublicJobPost[]>(
    `job_posts?${JOB_SELECT}&slug=eq.${encodeURIComponent(slug)}&status=eq.open&is_seed_data=eq.false&limit=1`
  );
  const job = rows?.[0] ?? null;
  return job && isPublishableMarketplaceJob(job) ? job : null;
}

export default async function handler(req: Request): Promise<Response> {
  const shell = await fetchIndexHtml(req.url);
  const path = resolveOriginalPath(req, "/jobs");

  try {
    const match = path.match(/^\/jobs\/([^/]+)$/);
    const slug = match ? decodeURIComponent(match[1]) : null;
    const landingSlug = slug ? resolveLandingSlug(slug) : null;

    if (slug && !landingSlug) {
      // ── Shift detail ──
      const job = await fetchJobBySlug(slug);
      if (!job) {
        // Closed/unknown shift: 404 for crawlers; browsers still boot the SPA.
        return htmlResponse(shell, 404, 60);
      }
      const seo = buildJobDetailSEO(job);
      const meta: HeadMeta = {
        title: seo.title,
        description: seo.description,
        canonical: `https://medibrick.com${seo.path}`,
        ogImage: seo.ogImage,
        jsonLd: seo.jsonLd,
      };
      const html = injectSnapshot(injectHead(shell, meta), "__MB_JOB__", job);
      return htmlResponse(html, 200, 300);
    }

    // ── List / landing ──
    const jobs = await fetchOpenJobs();
    let meta: HeadMeta;
    if (landingSlug) {
      const filtered = filterJobsByLanding(jobs, landingSlug);
      const pageMeta = getLandingMeta(landingSlug);
      const seo = buildJobsListSEO(filtered.length, pageMeta.heading);
      meta = {
        title: pageMeta.title,
        description: pageMeta.description,
        canonical: `https://medibrick.com/jobs/${landingSlug}`,
        jsonLd: seo.jsonLd,
      };
    } else {
      const seo = buildJobsListSEO(jobs.length);
      meta = {
        title: seo.title,
        description: seo.description,
        canonical: "https://medibrick.com/jobs",
        jsonLd: seo.jsonLd,
      };
    }
    const html = injectSnapshot(injectHead(shell, meta), "__MB_JOBS__", {
      fetchedAt: Date.now(),
      jobs,
    });
    return htmlResponse(html, 200, 300);
  } catch (err) {
    console.error("[render:edge] fail-open:", err);
    return htmlResponse(shell, 200, 60);
  }
}
