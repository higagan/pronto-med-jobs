/**
 * Deep QA/UX audit — Auth page (/auth) on production.
 * Usage: node scripts/product-review/deep-page-audit-auth.mjs [--base=https://medibrick.com]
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

const SEED_EMAIL =
  process.env.E2E_PRO_EMAIL ?? "dr.arjun.sharma@medibrick-seed.internal";
const SEED_PASSWORD = process.env.E2E_PRO_PASSWORD ?? "Seed@2026!";

const DESKTOP = { width: 1280, height: 900 };
const MOBILE = { width: 390, height: 844 };

const OUT_DIR = ensureReportsDir(resolveReportsDir(process.argv, "auth-page-audit"));
const SHOT_ROOT = path.join(OUT_DIR, "screenshots");

const interactions = [];
const issues = [];

function record(id, action, expected, actual, pass, extra = {}) {
  interactions.push({ id, action, expected, actual, pass, ...extra });
}

function issue(category, severity, section, problem, why, fix, evidence) {
  issues.push({ category, severity, section, problem, why, fix, evidence });
}

async function shot(page, viewport, name) {
  const dir = path.join(SHOT_ROOT, viewport);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  return `screenshots/${viewport}/${name}.png`;
}

async function clearAuthStorage(page) {
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 30000 }).catch(() => {});
  await page.evaluate(() => {
    const keys = [
      "mb_auth_redirect",
      "mb_pending_apply",
      "mb_apply_intent",
      "mb_post_shift_intent",
      "mb_job_apply_context",
    ];
    for (const k of keys) {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    }
  });
}

async function gotoAuth(page, path = "/auth") {
  await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await waitForAuthReady(page);
}

async function injectPostShiftIntent(page) {
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.evaluate(() => {
    const intent = {
      returnUrl: "/dashboard?action=post-shift",
      action: "post_shift",
      savedAt: Date.now(),
    };
    localStorage.setItem("mb_post_shift_intent", JSON.stringify(intent));
    sessionStorage.setItem("mb_post_shift_intent", JSON.stringify(intent));
    localStorage.setItem("mb_auth_redirect", "/dashboard?action=post-shift");
    sessionStorage.setItem("mb_auth_redirect", "/dashboard?action=post-shift");
  });
}

async function injectApplyIntent(page) {
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.evaluate(() => {
    const jobId = "audit-test-job-id";
    const slug = "emergency-night-physician-bengaluru-a9eef844";
    const ctx = {
      id: jobId,
      slug,
      title: "Emergency Night Physician",
      hospitalName: "Manipal Hospital Bangalore",
      compensation: 3800,
      shiftDate: "2026-07-15",
    };
    const intent = {
      returnUrl: `/jobs/${slug}`,
      jobId,
      action: "apply",
      savedAt: Date.now(),
    };
    localStorage.setItem("mb_job_apply_context", JSON.stringify(ctx));
    sessionStorage.setItem("mb_job_apply_context", JSON.stringify(ctx));
    localStorage.setItem("mb_apply_intent", JSON.stringify(intent));
    sessionStorage.setItem("mb_apply_intent", JSON.stringify(intent));
    localStorage.setItem("mb_pending_apply", jobId);
    sessionStorage.setItem("mb_pending_apply", jobId);
    localStorage.setItem("mb_auth_redirect", `/jobs/${slug}`);
    sessionStorage.setItem("mb_auth_redirect", `/jobs/${slug}`);
  });
}

async function headingText(page) {
  return page.locator("h1").first().innerText().catch(() => "");
}

async function waitForAuthReady(page) {
  await page.waitForLoadState("networkidle", { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(800);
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

async function auditViewport(browser, viewport) {
  console.log(`\n=== ${viewport.toUpperCase()} ===`);

  // --- Default /auth ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await clearAuthStorage(page);
    await gotoAuth(page);

    const h1 = await headingText(page);
    const google = await page.getByRole("button", { name: /continue with google/i }).isVisible();
    const phone = await page.getByRole("button", { name: /continue with phone/i }).isVisible();
    const email = await page.getByRole("button", { name: /continue with email/i }).isVisible();
    const pass = google && phone && email && /continue to medibrick/i.test(h1);
    const evidence = await shot(page, viewport, "auth-default");
    record("load-default", "Load /auth logged out", "Method chooser + Continue to MediBrick", { h1, google, phone, email }, pass, { evidence, viewport });

    if (!pass) {
      issue("Functional", "High", "Method chooser", "Default auth entry missing expected CTAs or heading", "Users cannot sign in", "Verify Auth.tsx deploy and button labels", evidence);
    }

    // Nav: Browse Jobs
    const browseLink = page.getByRole("link", { name: /browse jobs/i }).first();
    if (await browseLink.isVisible().catch(() => false)) {
      await browseLink.click();
      await page.waitForTimeout(600);
      const onJobs = page.url().includes("/jobs");
      record("nav-browse-jobs", "Click Browse Jobs in nav", "/jobs", page.url(), onJobs, { viewport });
      await page.goBack();
      await waitForAuthReady(page);
    }

    // Post a shift in nav
    const postShiftBtn = page.getByRole("button", { name: /post a shift/i }).first();
    if (await postShiftBtn.isVisible().catch(() => false)) {
      await postShiftBtn.click();
      await waitForAuthReady(page);
      const h1Post = await headingText(page);
      const postOk = /sign in to post your shift/i.test(h1Post);
      record("nav-post-shift", "Nav Post a shift", "Post-shift intent heading", h1Post, postOk, { viewport });
      if (!postOk) {
        issue("UX", "Medium", "Nav Post a shift", "Nav CTA did not show facility auth copy", "Hospital admins may see generic auth", "Ensure navigateToPostShiftAuth sets intent before /auth", await shot(page, viewport, "auth-nav-post-shift"));
      }
    }

    await ctx.close();
  }

  // --- intent=profile ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await clearAuthStorage(page);
    await gotoAuth(page, "/auth?intent=profile");
    const h1 = await headingText(page);
    const pass = /create your professional profile/i.test(h1);
    const evidence = await shot(page, viewport, "auth-intent-profile");
    record("intent-profile", "Load /auth?intent=profile", "Create your professional profile", h1, pass, { evidence, viewport });
    await ctx.close();
  }

  // --- Post-shift intent ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await clearAuthStorage(page);
    await injectPostShiftIntent(page);
    await gotoAuth(page);
    const h1 = await headingText(page);
    const applyCard = await page.getByText(/applying for/i).isVisible().catch(() => false);
    const pass = /sign in to post your shift/i.test(h1) && !applyCard;
    const evidence = await shot(page, viewport, "auth-intent-post-shift");
    record("intent-post-shift", "Post-shift intent", "Facility heading, no apply card", { h1, applyCard }, pass, { evidence, viewport });
    await ctx.close();
  }

  // --- Apply intent ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await clearAuthStorage(page);
    await injectApplyIntent(page);
    await gotoAuth(page);
    const h1 = await headingText(page);
    const applyCard = await page.getByText(/applying for/i).isVisible().catch(() => false);
    const jobTitle = await page.getByText(/emergency night physician/i).isVisible().catch(() => false);
    const pass = /sign in to apply/i.test(h1) && applyCard && jobTitle;
    const evidence = await shot(page, viewport, "auth-intent-apply");
    record("intent-apply", "Apply intent + job card", "Apply heading + summary card", { h1, applyCard, jobTitle }, pass, { evidence, viewport });
    await ctx.close();
  }

  // --- Email form ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await clearAuthStorage(page);
    await gotoAuth(page);
    await page.getByRole("button", { name: /continue with email/i }).click();
    await page.waitForTimeout(500);

    const emailInput = page.locator("#login-email");
    const passInput = page.locator("#login-password");
    const emailName = await emailInput.getAttribute("name");
    const emailAc = await emailInput.getAttribute("autocomplete");
    const passName = await passInput.getAttribute("name");
    const passAc = await passInput.getAttribute("autocomplete");
    const passHint = await passInput.getAttribute("enterkeyhint");

    const evidence = await shot(page, viewport, "auth-email-form");
    record("email-form", "Open email form", "email/password fields with name+autocomplete", { emailName, emailAc, passName, passAc, passHint }, emailName === "email" && passName === "password", { evidence, viewport });

    if (emailName !== "email" || passName !== "password") {
      issue("Accessibility", "Medium", "Email form", "Missing name/autocomplete on auth inputs", "Password managers may mis-fill fields", "Add name=email/password and autocomplete attrs", evidence);
    }

    // Forgot password — login form hidden
    await page.getByRole("button", { name: /forgot password/i }).click();
    await page.waitForTimeout(400);
    const loginVisible = await passInput.isVisible().catch(() => false);
    const forgotVisible = await page.locator("#forgot-email").isVisible().catch(() => false);
    const forgotEvidence = await shot(page, viewport, "auth-forgot");
    record("forgot-password", "Forgot password mode", "Only forgot form visible", { loginVisible, forgotVisible }, forgotVisible && !loginVisible, { evidence: forgotEvidence, viewport });

    if (loginVisible && forgotVisible) {
      issue("Accessibility", "High", "Forgot password", "Login password field still visible in forgot mode", "Duplicate fields confuse autofill/tab order", "Hide login form when mode===forgot", forgotEvidence);
    }

    // Back to chooser (ghost Back in forgot form)
    await page.getByRole("button", { name: /^back$/i }).first().click();
    await page.waitForTimeout(400);
    const backOk = await page.getByRole("button", { name: /continue with google/i }).isVisible();
    record("back-to-chooser", "Back from email form", "Method chooser", "visible", backOk, { viewport });

    await ctx.close();
  }

  // --- Phone form ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await clearAuthStorage(page);
    await gotoAuth(page);
    await page.getByRole("button", { name: /continue with phone/i }).click();
    await page.waitForTimeout(500);
    const phoneVisible = await page.locator("#phone").isVisible().catch(() => false);
    const evidence = await shot(page, viewport, "auth-phone-form");
    record("phone-form", "Open phone form", "Phone input visible", phoneVisible, phoneVisible, { evidence, viewport });
    await ctx.close();
  }

  // --- Invalid login ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await clearAuthStorage(page);
    await gotoAuth(page);
    await page.getByRole("button", { name: /continue with email/i }).click();
    await page.waitForTimeout(400);
    await page.locator("#login-email").fill("invalid@example.com");
    await page.locator("#login-password").fill("WrongPassword1!");
    await page.getByRole("button", { name: /^continue$/i }).click();
    await page.waitForTimeout(2500);
    const toast = await page.locator('[data-sonner-toast], [role="status"]').first().textContent().catch(() => "");
    const stillOnAuth = page.url().includes("/auth");
    const evidence = await shot(page, viewport, "auth-login-error");
    record("invalid-login", "Invalid credentials", "Error toast, stay on /auth", { toast, stillOnAuth }, stillOnAuth && /couldn|invalid|credentials/i.test(toast || ""), { evidence, viewport });
    await ctx.close();
  }

  // --- Valid seed login (desktop only to avoid double session) ---
  if (viewport === "desktop") {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await clearAuthStorage(page);
    await gotoAuth(page);
    await page.getByRole("button", { name: /continue with email/i }).click();
    await page.waitForTimeout(400);
    await page.locator("#login-email").fill(SEED_EMAIL);
    await page.locator("#login-password").fill(SEED_PASSWORD);
    await page.getByRole("button", { name: /^continue$/i }).click();

    let spinnerSeen = false;
    try {
      await page.getByText(/signed in.*continuing/i).waitFor({ timeout: 5000 });
      spinnerSeen = true;
      await shot(page, viewport, "auth-success-spinner");
    } catch {
      /* redirect may be fast */
    }

    await page.waitForURL((url) => !url.pathname.endsWith("/auth"), { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const finalUrl = page.url();
    const leftAuth = !finalUrl.includes("/auth");
    const evidence = await shot(page, viewport, "auth-after-login");
    record("seed-login", "Seed email login", "Leave /auth → jobs or dashboard", finalUrl, leftAuth, { evidence, viewport, spinnerSeen });

    if (!leftAuth) {
      issue("Functional", "Critical", "Email login", "Seed credentials did not redirect off /auth", "QA and users cannot sign in", "Check Supabase auth + redirect logic", evidence);
    }

    await ctx.close();
  }

  // --- UX / branding static checks on default ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await clearAuthStorage(page);
    await gotoAuth(page);

    const evidence = `screenshots/${viewport}/auth-default.png`;

    const metrics = await page.evaluate(() => {
      const h1 = document.querySelector("h1");
      const card = document.querySelector(".max-w-lg");
      const googleBtn = Array.from(document.querySelectorAll("button")).find((b) =>
        /google/i.test(b.textContent || ""),
      );
      const phoneBtn = Array.from(document.querySelectorAll("button")).find((b) =>
        /phone/i.test(b.textContent || ""),
      );
      const emailBtn = Array.from(document.querySelectorAll("button")).find((b) =>
        /continue with email/i.test(b.textContent || ""),
      );
      const postShiftNav = Array.from(document.querySelectorAll("button, a")).find((el) =>
        /post a shift/i.test(el.textContent || ""),
      );
      const rect = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { w: r.width, h: r.height };
      };
      const googleUsesChromeIcon = Boolean(
        googleBtn?.querySelector('svg.lucide-chrome, [class*="lucide-chrome"]'),
      );
      const emailIsBuried =
        emailBtn &&
        (/more options/i.test(emailBtn.textContent || "") ||
          emailBtn.className.includes("ghost"));
      const hasTermsOrPrivacy = /terms|privacy/i.test(document.body.innerText);
      return {
        cardWidth: card?.getBoundingClientRect().width ?? 0,
        viewportWidth: window.innerWidth,
        h1Size: h1 ? getComputedStyle(h1).fontSize : null,
        googleH: rect(googleBtn)?.h,
        phoneH: rect(phoneBtn)?.h,
        hasMediBricks: document.body.innerText.includes("MediBricks"),
        hasMediBrick: document.body.innerText.includes("MediBrick"),
        googleUsesChromeIcon,
        emailIsBuried,
        postShiftNavVisible: Boolean(postShiftNav),
        hasTermsOrPrivacy,
      };
    });

    if (metrics.hasMediBricks && !metrics.hasMediBrick) {
      issue("Branding", "Medium", "Page copy", "MediBricks (with S) visible on auth", "Brand inconsistency", "Use SITE_NAME MediBrick everywhere", evidence);
    }

    if (metrics.googleUsesChromeIcon) {
      issue(
        "Branding",
        "Medium",
        "Continue with Google button",
        "Uses Lucide Chrome icon instead of standard Google \"G\" logo",
        "Looks unofficial; may reduce trust for OAuth",
        "Use official Google brand SVG per Google sign-in guidelines",
        evidence,
      );
    }

    if (metrics.emailIsBuried) {
      issue(
        "UX",
        "Medium",
        "Email auth path",
        "Email is behind \"More options — continue with email\" ghost link; phone is the primary filled button",
        "Many professionals expect email-first; extra tap adds friction",
        "Promote email to equal weight with phone, or default to email on desktop",
        evidence,
      );
    }

    if (metrics.postShiftNavVisible) {
      issue(
        "UX",
        "Medium",
        "Navigation header on /auth",
        "Logged-out nav shows \"Post a shift\" while page goal is sign-in",
        "Competes with auth CTAs; confusing on an auth screen",
        "On /auth, hide post-shift CTA or use context-aware header",
        evidence,
      );
    }

    if (viewport === "desktop" && metrics.cardWidth > 0 && metrics.cardWidth < metrics.viewportWidth * 0.35) {
      issue(
        "UX",
        "Low",
        "Desktop layout (max-w-lg)",
        `Auth card ~${Math.round(metrics.cardWidth)}px on ${metrics.viewportWidth}px viewport`,
        "Large empty margins on laptop may feel mobile-only",
        "Consider md:max-w-xl or side visual on large screens",
        evidence,
      );
    }

    if (viewport === "mobile" && metrics.phoneH && metrics.phoneH < 44) {
      issue(
        "Mobile",
        "Medium",
        "Continue with phone",
        `Button height ${Math.round(metrics.phoneH)}px`,
        "Below 44px tap target guideline",
        "Use min-h-11 (44px) or h-14 on mobile CTAs",
        evidence,
      );
    }

    if (!metrics.hasTermsOrPrivacy && viewport === "desktop") {
      issue(
        "UX",
        "Low",
        "Legal / trust footer",
        "No visible Terms or Privacy links on auth page",
        "Expected on sign-up flows for trust/compliance",
        "Add compact Terms/Privacy footer on /auth",
        evidence,
      );
    }

    await ctx.close();
  }

  // --- Phone input a11y (once per viewport) ---
  {
    const ctx = await createContext(browser, viewport);
    const page = await ctx.newPage();
    await clearAuthStorage(page);
    await gotoAuth(page);
    await page.getByRole("button", { name: /continue with phone/i }).click();
    await page.waitForTimeout(400);
    const phoneAc = await page.locator("#phone").getAttribute("autocomplete");
    const phoneMode = await page.locator("#phone").getAttribute("inputmode");
    if (!phoneAc && !phoneMode) {
      issue(
        "Accessibility",
        "Low",
        "Phone input",
        "No autoComplete=\"tel\" or inputMode=\"tel\" on #phone",
        "Weaker mobile keyboard/autofill for phone path",
        "Add autoComplete=\"tel\" and inputMode=\"tel\"",
        `screenshots/${viewport}/auth-phone-form.png`,
      );
    }
    await ctx.close();
  }
}

function computeVerdicts() {
  const fails = interactions.filter((i) => !i.pass).length;
  const critical = issues.filter((i) => i.severity === "Critical").length;
  const high = issues.filter((i) => i.severity === "High").length;

  const functional =
    critical > 0 ? "Fail" : fails > 2 || high > 0 ? "Partial" : "Pass";
  const ux = issues.filter((i) => i.category === "UX" && ["Critical", "High"].includes(i.severity)).length > 0
    ? "Needs improvement"
    : issues.filter((i) => i.category === "UX").length > 2
      ? "Needs improvement"
      : "Strong";
  const mobile = issues.filter((i) => i.category === "Mobile" && i.severity !== "Low").length > 0
    ? "Issues found"
    : "Good";
  const branding = issues.filter((i) => i.category === "Branding" && i.severity !== "Low").length > 0
    ? "Average"
    : issues.filter((i) => i.category === "Branding").length > 0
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
  const strengths = [
    "Clear three-method auth chooser (Google, phone, email) with trust bullets on generic entry",
    "Intent-aware copy for apply, post-shift, and create-profile flows",
    "Job apply summary card surfaces shift context when arriving from Apply CTA",
    "Post-login spinner state hides forms during redirect",
    "Email form includes name/autocomplete attributes for password managers",
  ];

  const lines = [
    "# Auth Page Deep Audit",
    "",
    `**URL:** ${BASE}/auth`,
    `**Captured:** ${new Date().toISOString()}`,
    `**Environment:** Production`,
    "",
    "## Verdicts",
    "",
    `| Dimension | Verdict |`,
    `|-----------|---------|`,
    `| Functional | **${verdicts.functional}** |`,
    `| UX | **${verdicts.ux}** |`,
    `| Mobile | **${verdicts.mobile}** |`,
    `| Branding / design | **${verdicts.branding}** |`,
    `| **Score** | **${verdicts.score} / 10** |`,
    "",
    "## Page purpose",
    "",
    "Sign-in and sign-up entry for professionals and facilities; supports job-apply, post-shift, and create-profile intents with redirect after authentication.",
    "",
    "## Top strengths",
    "",
    ...strengths.map((s) => `- ${s}`),
    "",
    "## Issues found",
    "",
  ];

  if (issues.length === 0) {
    lines.push("_No automated issues recorded._", "");
  } else {
    for (const i of issues) {
      lines.push(
        `### ${i.section} (${i.severity})`,
        `- **Category:** ${i.category}`,
        `- **Problem:** ${i.problem}`,
        `- **Why it matters:** ${i.why}`,
        `- **Recommended fix:** ${i.fix}`,
        `- **Evidence:** ${i.evidence}`,
        "",
      );
    }
  }

  lines.push("## Interaction log", "", "| ID | Pass | Expected | Actual |", "|----|------|----------|--------|");
  for (const i of interactions) {
    const actual =
      typeof i.actual === "object" ? JSON.stringify(i.actual).slice(0, 80) : String(i.actual).slice(0, 80);
    lines.push(`| ${i.id} | ${i.pass ? "PASS" : "FAIL"} | ${i.expected?.slice?.(0, 60) ?? i.expected} | ${actual} |`);
  }

  lines.push("", "## Recommended fixes (priority)", "");
  const sorted = [...issues].sort((a, b) => {
    const rank = { Critical: 0, High: 1, Medium: 2, Low: 3 };
    return rank[a.severity] - rank[b.severity];
  });
  sorted.forEach((i, idx) => {
    lines.push(`${idx + 1}. [${i.severity}] ${i.problem} — ${i.fix}`);
  });

  lines.push("", "---", "", "_Page 1 complete. Awaiting approval before next page audit._");
  return lines.join("\n");
}

async function main() {
  console.log(`Auth deep audit → ${OUT_DIR}`);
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
    page: "Auth",
    url: `${BASE}/auth`,
    capturedAt: new Date().toISOString(),
    base: BASE,
    verdicts,
    interactions,
    issues,
  };

  fs.writeFileSync(path.join(OUT_DIR, "auth-page-audit.json"), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(OUT_DIR, "auth-page-audit.md"), buildMarkdown(verdicts));

  publishLatestReport(OUT_DIR, "auth-page-audit", {
    capturedAt: report.capturedAt,
    base: BASE,
    score: `${verdicts.score}/10`,
    summary: `Auth page: Functional ${verdicts.functional}, UX ${verdicts.ux}, Mobile ${verdicts.mobile}, Brand ${verdicts.branding}.`,
  });

  console.log(`\nDone. Score: ${verdicts.score}/10`);
  console.log(`Report: ${path.join(OUT_DIR, "auth-page-audit.md")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
