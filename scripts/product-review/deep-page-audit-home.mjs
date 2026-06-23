/**
 * Deep QA/UX audit — Homepage (/) on production.
 * Usage: node scripts/product-review/deep-page-audit-home.mjs [--base=https://medibrick.com]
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

const OUT_DIR = ensureReportsDir(resolveReportsDir(process.argv, "home-page-audit"));
const SHOT_ROOT = path.join(OUT_DIR, "screenshots");

const interactions = [];
const issues = [];

function record(id, action, expected, actual, pass, extra = {}) {
  interactions.push({ id, action, expected, actual, pass, ...extra });
}

function issue(category, severity, section, problem, why, fix, evidence) {
  issues.push({
    id: `HOME-${String(issues.length + 1).padStart(3, "0")}`,
    category,
    severity,
    section,
    problem,
    why,
    fix,
    evidence,
  });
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
  });
}

async function gotoHome(page) {
  const res = await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForLoadState("networkidle", { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(500);
  return res;
}

async function auditViewport(browser, viewport) {
  console.log(`\n=== ${viewport.toUpperCase()} ===`);
  const isMobile = viewport === "mobile";

  // --- Default load ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    const res = await gotoHome(page);
    const status = res?.status() ?? 0;
    const h1 = await page.locator("h1").first().innerText().catch(() => "");
    const findShifts = await page.getByRole("button", { name: /find shifts/i }).first().isVisible().catch(() => false);
    const forHospitals = await page.getByRole("button", { name: /^for hospitals$/i }).first().isVisible().catch(() => false);
    const pass = status === 200 && /staff every shift/i.test(h1) && findShifts && forHospitals;
    const evidence = await shot(page, viewport, "home-default");
    record(
      "load-default",
      "Load /",
      "200 + hero h1 + primary CTAs",
      { status, h1: h1.slice(0, 60), findShifts, forHospitals },
      pass,
      { evidence, viewport },
    );
    if (status !== 200) {
      issue("Functional", "Critical", "Page load", `Homepage returned HTTP ${status}`, "Landing page is top of funnel", "Fix deploy/routing", evidence);
    }
    await ctx.close();
  }

  // --- Hero CTA: Find shifts ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await gotoHome(page);
    await page.getByRole("button", { name: /find shifts/i }).first().click();
    await page.waitForTimeout(600);
    const onJobs = page.url().includes("/jobs");
    record("hero-find-shifts", "Hero Find shifts", "/jobs", page.url(), onJobs, { viewport });
    await ctx.close();
  }

  // --- Hero CTA: For hospitals ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await gotoHome(page);
    await page.getByRole("button", { name: /^for hospitals$/i }).first().click();
    await page.waitForTimeout(600);
    const onPage = page.url().includes("/for-hospitals");
    record("hero-for-hospitals", "Hero For hospitals", "/for-hospitals", page.url(), onPage, { viewport });
    await ctx.close();
  }

  // --- Nav Browse Jobs ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await gotoHome(page);
    if (isMobile) {
      await page.getByRole("button", { name: /toggle menu/i }).click();
      await page.waitForTimeout(300);
    }
    const link = page.getByRole("link", { name: /browse jobs/i }).first();
    if (await link.isVisible().catch(() => false)) {
      await link.click();
      await page.waitForTimeout(600);
      record("nav-browse-jobs", "Nav Browse Jobs", "/jobs", page.url(), page.url().includes("/jobs"), { viewport });
    }
    await ctx.close();
  }

  // --- Post a shift (how-it-works card) ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await gotoHome(page);
    await page.evaluate(() => document.querySelector("#how-it-works")?.scrollIntoView());
    await page.waitForTimeout(400);
    const evidence = await shot(page, viewport, "home-how-it-works");
    const postBtn = page.getByRole("button", { name: /post a shift/i }).first();
    await postBtn.click();
    await page.waitForTimeout(800);
    const onAuth = page.url().includes("/auth");
    const heading = await page.locator("h1").first().innerText().catch(() => "");
    const postShiftCopy = /post your shift/i.test(heading);
    record(
      "post-shift-cta",
      "Post a shift CTA",
      "/auth with post-shift intent",
      { url: page.url(), heading: heading.slice(0, 50) },
      onAuth && postShiftCopy,
      { evidence, viewport },
    );
    await ctx.close();
  }

  // --- Create profile footer link ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await gotoHome(page);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);
    const evidence = await shot(page, viewport, "home-footer");
    const link = page.locator("footer").getByRole("link", { name: /create profile/i });
    if (await link.isVisible().catch(() => false)) {
      await link.click();
      await page.waitForTimeout(800);
      const ok =
        page.url().includes("intent=profile") ||
        (page.url().includes("/auth") && (await page.locator("h1").first().innerText().catch(() => "")).includes("profile"));
      record("footer-create-profile", "Footer Create profile", "/auth?intent=profile", page.url(), ok, { evidence, viewport });
    }
    await ctx.close();
  }

  // --- Verification section link ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await gotoHome(page);
    await page.getByRole("link", { name: /see how verification works/i }).scrollIntoViewIfNeeded();
    await page.getByRole("link", { name: /see how verification works/i }).click();
    await page.waitForTimeout(600);
    const evidence = await shot(page, viewport, "home-verification-link");
    record(
      "verification-link",
      "Verification section link",
      "/verification-process",
      page.url(),
      page.url().includes("/verification"),
      { evidence, viewport },
    );
    await ctx.close();
  }

  // --- Browse jobs (professionals section) ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await gotoHome(page);
    const browseBtn = page.getByRole("button", { name: /browse jobs/i }).first();
    await browseBtn.scrollIntoViewIfNeeded();
    await browseBtn.click();
    await page.waitForTimeout(600);
    record("section-browse-jobs", "Browse jobs section CTA", "/jobs", page.url(), page.url().includes("/jobs"), { viewport });
    await ctx.close();
  }

  // --- UX / branding static checks ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await gotoHome(page);
    const evidence = `screenshots/${viewport}/home-default.png`;

    const metrics = await page.evaluate(() => {
      const h1 = document.querySelector("h1");
      const heroImg = document.querySelector("section img");
      const trustLine = document.querySelector("section p.text-sm.text-muted-foreground");
      return {
        hasMediBricks: document.body.innerText.includes("MediBricks"),
        hasMediBrick: document.body.innerText.includes("MediBrick"),
        h1Text: h1?.innerText?.slice(0, 80) ?? "",
        heroImgAlt: heroImg?.getAttribute("alt") ?? null,
        heroImgExternal: Boolean(
          heroImg?.getAttribute("src")?.includes("unsplash") ||
            heroImg?.getAttribute("src")?.includes("images.unsplash"),
        ),
        hasTermsOrPrivacy: /terms|privacy/i.test(document.body.innerText),
        postShiftNav: Array.from(document.querySelectorAll("button")).some((b) =>
          /post a shift/i.test(b.textContent || ""),
        ),
        trustLineLength: trustLine?.innerText?.length ?? 0,
      };
    });

    if (metrics.hasMediBricks && !metrics.hasMediBrick) {
      issue("Branding", "Medium", "Brand name", "MediBricks (with S) without MediBrick", "Inconsistent branding", "Use SITE_NAME MediBrick", evidence);
    }
    if (metrics.heroImgExternal) {
      issue(
        "Branding",
        "Low",
        "Hero image",
        "Hero uses external Unsplash URL",
        "Third-party dependency; may break or feel generic",
        "Host hero image on MediBrick CDN/domain",
        evidence,
      );
    }
    if (!metrics.heroImgAlt) {
      issue("Accessibility", "Low", "Hero image", "Missing or empty hero image alt", "Screen readers", "Add descriptive alt text", evidence);
    }
    if (!metrics.hasTermsOrPrivacy) {
      issue(
        "UX",
        "Low",
        "Footer legal links",
        "No Terms or Privacy links in homepage footer",
        "Trust/compliance gap vs /auth",
        "Add Terms/Privacy to footer",
        evidence,
      );
    }
    if (viewport === "mobile" && metrics.trustLineLength > 0) {
      const trustWrap = await page.evaluate(() => {
        const el = Array.from(document.querySelectorAll("p.text-sm.text-muted-foreground")).find((p) =>
          /verified credentials/i.test(p.textContent || ""),
        );
        if (!el) return false;
        return el.scrollHeight > el.clientHeight + 2;
      });
      if (trustWrap) {
        issue(
          "Mobile",
          "Low",
          "Hero trust line",
          "Trust bullets wrap awkwardly on mobile",
          "Hurts scanability",
          "Stack vertically on sm breakpoint",
          evidence,
        );
      }
    }

    await ctx.close();
  }
}

function computeVerdicts() {
  const fails = interactions.filter((i) => !i.pass).length;
  const critical = issues.filter((i) => i.severity === "Critical").length;
  const high = issues.filter((i) => i.severity === "High").length;
  const mediumUx = issues.filter((i) => i.category === "UX" && i.severity === "Medium").length;

  const functional = critical > 0 ? "Fail" : fails > 2 || high > 0 ? "Partial" : "Pass";
  const ux =
    mediumUx > 1 || issues.filter((i) => i.category === "UX" && i.severity !== "Low").length > 0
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
    "# Homepage Deep Audit (Page 3)",
    "",
    `**URL:** ${BASE}/`,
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
    "Top-of-funnel landing for hospitals and professionals; routes to jobs, auth, and marketing pages.",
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

  lines.push("", "---", "", "_Page 3 complete. Awaiting approval before Page 4._");
  return lines.join("\n");
}

async function main() {
  console.log(`Homepage deep audit → ${OUT_DIR}`);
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
    page: "Homepage",
    url: `${BASE}/`,
    capturedAt: new Date().toISOString(),
    base: BASE,
    verdicts,
    interactions,
    issues,
  };

  fs.writeFileSync(path.join(OUT_DIR, "home-page-audit.json"), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(OUT_DIR, "home-page-audit.md"), buildMarkdown(verdicts));

  publishLatestReport(OUT_DIR, "home-page-audit", {
    capturedAt: report.capturedAt,
    base: BASE,
    score: `${verdicts.score}/10`,
    summary: `Homepage: Functional ${verdicts.functional}, UX ${verdicts.ux}, Mobile ${verdicts.mobile}, Brand ${verdicts.branding}.`,
  });

  console.log(`\nDone. Score: ${verdicts.score}/10`);
  console.log(`Report: ${path.join(OUT_DIR, "home-page-audit.md")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
