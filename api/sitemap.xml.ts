/**
 * Sitemap on the Edge runtime — no Node boot, CDN-cached for an hour.
 * Fail-open: if Supabase is unreachable we still serve the static pages
 * rather than a 500 (crawlers punish erroring sitemaps).
 */
import { SITE_URL, ALL_LANDING_SLUGS } from "../src/lib/job-constants.js";
import { isPublishableMarketplaceJob, type PublicJobPost } from "../src/lib/job-types.js";
import { restSelect } from "./_lib/edge-seo.js";

export const config = { runtime: "edge" };

function urlEntry(loc: string, changefreq: string, priority: string): string {
  return `  <url><loc>${loc}</loc><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`;
}

const STATIC_PAGES = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/for-hospitals", changefreq: "monthly", priority: "0.9" },
  { path: "/for-professionals", changefreq: "monthly", priority: "0.9" },
  { path: "/how-it-works", changefreq: "monthly", priority: "0.8" },
  { path: "/verification-process", changefreq: "monthly", priority: "0.8" },
  { path: "/jobs", changefreq: "daily", priority: "0.9" },
  { path: "/blog", changefreq: "weekly", priority: "0.7" },
];

export default async function handler(_req: Request): Promise<Response> {
  const entries: string[] = STATIC_PAGES.map((p) =>
    urlEntry(`${SITE_URL}${p.path}`, p.changefreq, p.priority)
  );

  for (const slug of ALL_LANDING_SLUGS) {
    entries.push(urlEntry(`${SITE_URL}/jobs/${slug}`, "daily", "0.85"));
  }

  // Dynamic entries — restSelect returns null on any failure, never throws.
  const [jobs, hospitals, blogs] = await Promise.all([
    restSelect<PublicJobPost[]>(
      "job_posts?select=slug,title,department,required_specialization,shift_date,hospital_profiles(hospital_name)&status=eq.open&is_seed_data=eq.false"
    ),
    restSelect<{ slug: string | null }[]>("hospital_profiles?select=slug&slug=not.is.null"),
    restSelect<{ slug: string }[]>("blog_posts?select=slug&status=eq.published"),
  ]);

  for (const job of jobs ?? []) {
    if (job.slug && isPublishableMarketplaceJob(job)) {
      entries.push(urlEntry(`${SITE_URL}/jobs/${job.slug}`, "daily", "0.8"));
    }
  }
  for (const row of hospitals ?? []) {
    if (row.slug) entries.push(urlEntry(`${SITE_URL}/hospitals/${row.slug}`, "weekly", "0.75"));
  }
  for (const row of blogs ?? []) {
    if (row.slug) entries.push(urlEntry(`${SITE_URL}/blog/${row.slug}`, "weekly", "0.6"));
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
