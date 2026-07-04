/**
 * Deep QA/UX audit — Browse Jobs page (/jobs) on production.
 * Usage: node scripts/product-review/deep-page-audit-jobs.mjs [--base=https://medibrick.com]
 */
import { chromium, devices } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  ensureReportsDir,
  publishLatestReport,
  resolveReportsDir,
} from "./cursor-reports-path.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE =
  process.argv.find((a) => a.startsWith("--base="))?.split("=")[1] ??
  "https://medibrick.com";

const DESKTOP = { width: 1280, height: 900 };
const MOBILE = { width: 390, height: 844 };

const OUT_DIR = ensureReportsDir(resolveReportsDir(process.argv, "jobs-page-audit"));
const SHOT_ROOT = path.join(OUT_DIR, "screenshots");

const interactions = [];
const issues = [];
let firstJobSlug = null;

function record(id, action, expected, actual, pass, extra = {}) {
  interactions.push({ id, action, expected, actual, pass, ...extra });
}

function issue(category, severity, section, problem, why, fix, evidence) {
  issues.push({ id: `JOBS-${String(issues.length + 1).padStart(3, "0")}`, category, severity, section, problem, why, fix, evidence });
}

async function shot(page, viewport, name) {
  const dir = path.join(SHOT_ROOT, viewport);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  return `screenshots/${viewport}/${name}.png`;
}

function createContext(browser, viewport) {
  const isMobile = viewport === "mobile";
  return browser.newContext({
    viewport: isMobile ? MOBILE : DESKTOP,
    userAgent: isMobile ? devices["iPhone 13"].userAgent : undefined,
    deviceScaleFactor: isMobile ? 2 : 1,
    isMobile,
    hasTouch: isMobile,
    geolocation: { latitude: 12.9716, longitude: 77.5946 },
    permissions: ["geolocation"],
  });
}

async function waitForJobsReady(page, timeout = 60000) {
  await page.goto(`${BASE}/jobs`, { waitUntil: "domcontentloaded", timeout });
  await page.waitForLoadState("networkidle", { timeout }).catch(() => {});
  await Promise.race([
    page.getByText(/Finding shifts near you/i).waitFor({ state: "hidden", timeout }),
    page.getByRole("button", { name: /try again/i }).waitFor({ timeout }),
    page.getByText(/shifts are filling up fast|no shifts match/i).waitFor({ timeout }),
    page.locator("h3").first().waitFor({ timeout }),
  ]).catch(() => {});
  await page.waitForTimeout(600);
}

function jobListItems(page) {
  return page.locator('[role="button"][tabindex="0"]').filter({ has: page.locator("h3") });
}

async function openFirstJob(page) {
  const item = jobListItems(page).first();
  await item.locator("h3").click();
}

/** Open first shift and wait until detail view (slug URL or Apply CTA) is ready. */
async function ensureJobDetailReady(page, isMobile) {
  const onDetail = /\/jobs\/[^/]+/.test(page.url());
  if (!onDetail) {
    const count = await jobListItems(page).count();
    if (count === 0) return false;
    await openFirstJob(page);
    await page.waitForURL(/\/jobs\/[^/?#]+/, { timeout: 20000 }).catch(() => {});
  }

  const applyLocator = isMobile
    ? page.locator(".lg\\:hidden.fixed.bottom-0").getByRole("button", { name: /^Apply$/ })
    : page.locator(".hidden.lg\\:flex").getByRole("button", { name: /apply now/i });

  try {
    await applyLocator.first().waitFor({ state: "visible", timeout: 20000 });
    return true;
  } catch {
    // Fallback: any visible apply CTA on the page
    const fallback = page.getByRole("button", { name: /apply now|^apply$/i });
    if ((await fallback.count()) === 0) return false;
    await fallback.first().waitFor({ state: "visible", timeout: 5000 });
    return true;
  }
}

function applyButton(page, isMobile) {
  const mobileBar = page.locator(".lg\\:hidden.fixed.bottom-0");
  if (isMobile) {
    return mobileBar.getByRole("button", { name: /^Apply$/ });
  }
  return page
    .locator(".hidden.lg\\:flex")
    .getByRole("button", { name: /apply now/i })
    .or(page.getByRole("button", { name: /apply now/i }));
}

async function waitForApplyAuthFlow(page) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (page.url().includes("/auth")) {
      return { onAuth: true, sheetOpen: false, dialogTitle: null };
    }
    const dialog = page.getByRole("dialog").filter({ hasText: /apply for this shift/i });
    if (await dialog.isVisible().catch(() => false)) {
      return { onAuth: false, sheetOpen: true, dialogTitle: "Apply for this shift" };
    }
    if (await page.getByRole("button", { name: /continue with google/i }).isVisible().catch(() => false)) {
      return { onAuth: false, sheetOpen: true, dialogTitle: "auth sheet" };
    }
    await page.waitForTimeout(250);
  }
  return { onAuth: false, sheetOpen: false, dialogTitle: null };
}

async function runApplyLoggedOutTest(page, isMobile, viewport) {
  await waitForJobsReady(page);
  const jobCount = await jobListItems(page).count();
  if (jobCount === 0) {
    record("apply-logged-out", "Apply while logged out", "Auth sheet or /auth", "no jobs loaded", false, {
      viewport,
    });
    return;
  }

  const detailReady = await ensureJobDetailReady(page, isMobile);
  if (!detailReady) {
    const evidence = await shot(page, viewport, "jobs-apply-logged-out");
    record("apply-logged-out", "Apply while logged out", "Auth sheet or /auth", "Apply CTA not visible", false, {
      evidence,
      viewport,
    });
    return;
  }

  const applyBtn = applyButton(page, isMobile).first();
  await applyBtn.scrollIntoViewIfNeeded();
  await applyBtn.click();

  const flow = await waitForApplyAuthFlow(page);
  const pass = flow.onAuth || flow.sheetOpen;
  const evidence = await shot(page, viewport, "jobs-apply-logged-out");
  record(
    "apply-logged-out",
    "Apply while logged out",
    "Auth sheet or /auth",
    { ...flow, url: page.url() },
    pass,
    { evidence, viewport },
  );
}

async function auditViewport(browser, viewport) {
  console.log(`\n=== ${viewport.toUpperCase()} ===`);
  const isMobile = viewport === "mobile";

  // --- Default load ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    const res = await page.goto(`${BASE}/jobs`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await waitForJobsReady(page);

    const status = res?.status() ?? 0;
    const hasSearch = await page.getByLabel(/search healthcare shifts/i).isVisible().catch(() => false);
    const hasLive = await page.getByText(/find healthcare shifts/i).isVisible().catch(() => false);
    const jobCount = await jobListItems(page).count();
    const hasError = await page.getByRole("button", { name: /try again/i }).isVisible().catch(() => false);
    const pass = status === 200 && hasSearch && hasLive && !hasError;
    const evidence = await shot(page, viewport, "jobs-default");

    record(
      "load-default",
      "Load /jobs",
      "200, search + live banner, no fetch error",
      { status, hasSearch, hasLive, jobCount, hasError },
      pass,
      { evidence, viewport },
    );

    if (status !== 200) {
      issue("Functional", "Critical", "Page load", `/jobs returned HTTP ${status}`, "Browse Jobs is core entry", "Fix server/SPA routing", evidence);
    }
    if (hasError) {
      issue("Functional", "Critical", "Job fetch", "Jobs failed to load — Try again shown", "Users cannot browse shifts", "Check Supabase + API", evidence);
    }

    if (jobCount > 0 && !firstJobSlug) {
      await openFirstJob(page);
      await page.waitForTimeout(800);
      const m = page.url().match(/\/jobs\/([^/?#]+)/);
      if (m) firstJobSlug = m[1];
      if (isMobile) {
        await page.getByRole("button", { name: /all shifts|find shifts/i }).click();
        await page.waitForTimeout(600);
      } else {
        await page.goto(`${BASE}/jobs`, { waitUntil: "domcontentloaded" });
        await waitForJobsReady(page);
      }
    }

    await ctx.close();
  }

  // --- Search ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await waitForJobsReady(page);

    const search = page.getByLabel(/search healthcare shifts/i);
    await search.fill("zzznomatchaudit");
    await page.waitForTimeout(800);
    const emptyVisible = await page.getByText(/no shifts match your search/i).isVisible().catch(() => false);
    const evidence = await shot(page, viewport, "jobs-search-empty");
    record(
      "search-empty",
      "Search with no matches",
      "Empty state message",
      emptyVisible ? "No shifts match" : "not shown",
      emptyVisible,
      { evidence, viewport },
    );

    await search.fill("");
    await page.waitForTimeout(400);
    await ctx.close();
  }

  // --- Today chip ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await waitForJobsReady(page);

    const todayBtn = page.getByRole("button", { name: /^today$/i });
    if (await todayBtn.isVisible().catch(() => false)) {
      await todayBtn.click();
      await page.waitForTimeout(500);
      const active = await todayBtn.evaluate((el) =>
        el.className.includes("bg-primary") || el.className.includes("text-primary-foreground"),
      );
      const evidence = await shot(page, viewport, "jobs-chip-today");
      record("chip-today", "Tap Today chip", "Chip activates", active, active, { evidence, viewport });
    }

    await ctx.close();
  }

  // --- Filters dialog ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await waitForJobsReady(page);

    const filterBtn = page
      .getByRole("button", { name: /filters/i })
      .or(page.locator("main .sticky button").filter({ has: page.locator("svg") }).last());
    if (await filterBtn.first().isVisible().catch(() => false)) {
      await filterBtn.first().click();
    await page.waitForTimeout(400);
    const dialogVisible = await page.getByRole("dialog").isVisible().catch(() => false);
    const titleVisible = await page.getByText(/filter shifts/i).isVisible().catch(() => false);
    const evidence = await shot(page, viewport, "jobs-filters");
    record(
      "open-filters",
      "Open filters dialog",
      "Filter Shifts dialog",
      { dialogVisible, titleVisible },
      dialogVisible && titleVisible,
      { evidence, viewport },
    );

    if (dialogVisible) {
      await page.getByRole("button", { name: /show results/i }).click();
      await page.waitForTimeout(300);
    }
    } else {
      record("open-filters", "Open filters dialog", "Filter Shifts dialog", "filter button not found", false, { viewport });
    }
    await ctx.close();
  }

  // --- Job detail from list ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await waitForJobsReady(page);

    const count = await jobListItems(page).count();
    if (count === 0) {
      record("job-detail", "Click first job", "Detail view", "no jobs", false, { viewport });
    } else {
      await openFirstJob(page);
      await page.waitForTimeout(1000);
      const onSlug = /\/jobs\/.+/.test(page.url());
      const applyVisible = await page.getByRole("button", { name: /apply/i }).first().isVisible().catch(() => false);
      const evidence = await shot(page, viewport, isMobile ? "jobs-detail-mobile" : "jobs-detail-desktop");
      record(
        "job-detail",
        "Click first job",
        "Navigate to /jobs/:slug + Apply CTA",
        { url: page.url(), applyVisible },
        onSlug && applyVisible,
        { evidence, viewport },
      );

      if (isMobile) {
        const back = page.getByRole("button", { name: /all shifts|find shifts/i });
        const backVisible = await back.isVisible().catch(() => false);
        record("mobile-back-visible", "Mobile detail back button", "All shifts / Find shifts", backVisible, backVisible, { viewport });
        if (backVisible) {
          await back.click();
          await page.waitForTimeout(600);
          const onList = page.url().endsWith("/jobs") || page.url().endsWith("/jobs/");
          const listEvidence = await shot(page, viewport, "jobs-back-to-list");
          record("mobile-back", "Back to list", "/jobs", page.url(), onList, { evidence: listEvidence, viewport });
        }
      }
    }
    await ctx.close();
  }

  // --- Direct job URL (desktop only, reuse slug) ---
  if (!isMobile && firstJobSlug) {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await page.goto(`${BASE}/jobs/${firstJobSlug}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForTimeout(2000);
    const applyVisible = await page.getByRole("button", { name: /apply/i }).first().isVisible().catch(() => false);
    const listVisible = await jobListItems(page).first().isVisible().catch(() => false);
    const evidence = await shot(page, viewport, "jobs-direct-slug");
    record(
      "direct-slug",
      "Load /jobs/:slug directly",
      "Detail + desktop list panel",
      { applyVisible, listVisible, slug: firstJobSlug },
      applyVisible && listVisible,
      { evidence, viewport },
    );
    await ctx.close();
  }

  // --- Apply logged out (opens auth flow) ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await runApplyLoggedOutTest(page, isMobile, viewport);
    await ctx.close();
  }

  // --- UX / branding static checks ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await waitForJobsReady(page);
    const evidence = `screenshots/${viewport}/jobs-default.png`;

    const metrics = await page.evaluate(() => {
      const search = document.querySelector('input[aria-label*="Search"]');
      const cards = Array.from(document.querySelectorAll("h3")).filter((h) =>
        h.closest('[role="button"]'),
      );
      const firstCard = cards[0]?.closest('[role="button"]');
      const body = document.body.innerText;
      return {
        hasMediBricks: body.includes("MediBricks"),
        hasMediBrick: body.includes("MediBrick"),
        searchHasAria: Boolean(search?.getAttribute("aria-label")),
        jobCardCount: cards.length,
        firstCardHasRate: firstCard ? /₹|rate/i.test(firstCard.innerText) : false,
        shiftCountVisible: /\d+\s+shifts?/i.test(body),
      };
    });

    if (metrics.hasMediBricks && !metrics.hasMediBrick) {
      issue("Branding", "Medium", "Page copy", "MediBricks (with S) visible", "Brand inconsistency", "Use MediBrick everywhere", evidence);
    }
    if (!metrics.searchHasAria) {
      issue("Accessibility", "Low", "Search input", "Missing aria-label on search", "Screen readers", "Add aria-label", evidence);
    }
    if (isMobile) {
      const filterNamed =
        (await page.locator('button[aria-label*="Filter" i]').count()) > 0 ||
        (await page.getByRole("button", { name: /filter/i }).count()) > 0;
      if (!filterNamed) {
        issue(
          "Accessibility",
          "Medium",
          "Filters button (mobile)",
          "Filter control is icon-only with no accessible name on narrow viewports",
          "Screen reader and automation users cannot identify the filter action",
          "Add aria-label=\"Filter shifts\" to the filters button",
          evidence,
        );
      }
    }
    if (metrics.jobCardCount > 0 && !metrics.firstCardHasRate) {
      issue("UX", "Low", "Job cards", "First card missing visible rate", "Compensation is key decision factor", "Show ₹/hr on list items", evidence);
    }

    await ctx.close();
  }
}

function computeVerdicts() {
  const fails = interactions.filter((i) => !i.pass).length;
  const critical = issues.filter((i) => i.severity === "Critical").length;
  const high = issues.filter((i) => i.severity === "High").length;
  const medium = issues.filter((i) => i.category === "UX" && i.severity === "Medium").length;

  const functional = critical > 0 ? "Fail" : fails > 2 || high > 0 ? "Partial" : "Pass";
  const ux =
    issues.filter((i) => i.category === "UX" && ["Critical", "High"].includes(i.severity)).length > 0
      ? "Needs improvement"
      : medium > 1 || issues.filter((i) => i.category === "UX").length > 2
        ? "Needs improvement"
        : issues.filter((i) => i.category === "UX").length > 0
          ? "Needs improvement"
          : "Strong";
  const mobile = issues.filter((i) => i.category === "Mobile" && i.severity !== "Low").length > 0
    ? "Issues found"
    : fails > 0 && interactions.some((i) => i.viewport === "mobile" && !i.pass)
      ? "Issues found"
      : "Good";
  const branding = issues.some((i) => i.category === "Branding" && i.severity !== "Low")
    ? "Average"
    : issues.some((i) => i.category === "Branding")
      ? "Average"
      : "Strong";

  let score = 10;
  score -= critical * 2.5;
  score -= high * 1.2;
  score -= issues.filter((i) => i.severity === "Medium").length * 0.5;
  score -= fails * 0.3;
  score = Math.max(1, Math.min(10, Math.round(score * 10) / 10));

  return { functional, ux, mobile, branding, score };
}

function buildMarkdown(verdicts) {
  const lines = [
    "# Browse Jobs Page Deep Audit (Page 2)",
    "",
    `**URL:** ${BASE}/jobs`,
    `**Captured:** ${new Date().toISOString()}`,
    `**Environment:** ${BASE.includes("localhost") ? "Local dev" : "Production"}`,
    "",
    "## Verdicts",
    "",
    "| Dimension | Verdict |",
    "|-----------|---------|",
    `| Functional | **${verdicts.functional}** |`,
    `| UX | **${verdicts.ux}** |`,
    `| Mobile | **${verdicts.mobile}** |`,
    `| Branding / design | **${verdicts.branding}** |`,
    `| **Score** | **${verdicts.score} / 10** |`,
    "",
    "## Page purpose",
    "",
    "Primary marketplace for professionals to discover, filter, and apply to open healthcare shifts.",
    "",
    "## Issues found",
    "",
  ];

  if (issues.length === 0) {
    lines.push("_No automated issues recorded._", "");
  } else {
    for (const i of issues) {
      lines.push(
        `### ${i.section} (${i.severity}) — ${i.id}`,
        `- **Category:** ${i.category}`,
        `- **Problem:** ${i.problem}`,
        `- **Why it matters:** ${i.why}`,
        `- **Recommended fix:** ${i.fix}`,
        `- **Evidence:** ${i.evidence}`,
        "",
      );
    }
  }

  lines.push("## Interaction log", "", "| ID | Pass | Viewport | Expected | Actual |", "|----|------|----------|----------|--------|");
  for (const i of interactions) {
    const actual =
      typeof i.actual === "object" ? JSON.stringify(i.actual).slice(0, 70) : String(i.actual).slice(0, 70);
    lines.push(`| ${i.id} | ${i.pass ? "PASS" : "FAIL"} | ${i.viewport || ""} | ${String(i.expected).slice(0, 40)} | ${actual} |`);
  }

  lines.push("", "## Recommended fixes (priority)", "");
  const sorted = [...issues].sort((a, b) => {
    const rank = { Critical: 0, High: 1, Medium: 2, Low: 3 };
    return rank[a.severity] - rank[b.severity];
  });
  sorted.forEach((i, idx) => {
    lines.push(`${idx + 1}. [${i.severity}] ${i.problem} — ${i.fix}`);
  });

  lines.push("", "---", "", "_Page 2 complete. Awaiting approval before Page 3._");
  return lines.join("\n");
}

async function main() {
  console.log(`Jobs deep audit → ${OUT_DIR}`);
  fs.mkdirSync(SHOT_ROOT, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  try {
    await auditViewport(browser, "desktop");
    await auditViewport(browser, "mobile");
  } finally {
    await browser.close();
  }

  const verdicts = computeVerdicts();
  const report = {
    page: "Browse Jobs",
    url: `${BASE}/jobs`,
    capturedAt: new Date().toISOString(),
    base: BASE,
    verdicts,
    interactions,
    issues,
    sampleJobSlug: firstJobSlug,
  };

  fs.writeFileSync(path.join(OUT_DIR, "jobs-page-audit.json"), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(OUT_DIR, "jobs-page-audit.md"), buildMarkdown(verdicts));

  publishLatestReport(OUT_DIR, "jobs-page-audit", {
    capturedAt: report.capturedAt,
    base: BASE,
    score: `${verdicts.score}/10`,
    summary: `Jobs page: Functional ${verdicts.functional}, UX ${verdicts.ux}, Mobile ${verdicts.mobile}, Brand ${verdicts.branding}.`,
  });

  console.log(`\nDone. Score: ${verdicts.score}/10`);
  console.log(`Report: ${path.join(OUT_DIR, "jobs-page-audit.md")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
