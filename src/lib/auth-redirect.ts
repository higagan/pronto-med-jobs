import {
  clearJobApplyContext,
  jobToApplyContext,
  saveJobApplyContext,
} from "./job-apply-context";

export type { JobApplyContext } from "./job-apply-context";
export { getJobApplyContext, hasJobApplyContext, clearJobApplyContext } from "./job-apply-context";

const PENDING_APPLY_KEY = "mb_pending_apply";

/** Validates post-auth redirect paths. Prevents open redirects. */
export function safeRedirect(path: string | null): string {
  if (!path) return "/dashboard";
  if (!path.startsWith("/") || path.startsWith("//")) return "/dashboard";
  if (/^\/(jobs|dashboard|profile|admin)/.test(path)) return path;
  return "/dashboard";
}

export function saveAuthRedirect(path?: string) {
  const target = path ?? window.location.pathname + window.location.search;
  sessionStorage.setItem("mb_auth_redirect", target);
}

/** Remember return path by job slug so auth lands back on the same shift. */
export function saveJobApplyRedirect(job: {
  slug?: string | null;
  id: string;
  title: string;
  hospital_profiles?: { hospital_name?: string } | null;
  compensation?: number | null;
  shift_date: string;
}) {
  const query = window.location.search;
  const path = job.slug ? `/jobs/${job.slug}${query}` : `/jobs/${job.id}${query}`;
  sessionStorage.setItem("mb_auth_redirect", path);
  sessionStorage.setItem(PENDING_APPLY_KEY, job.id);
  saveJobApplyContext(jobToApplyContext(job));
}

export function hasPendingApply(): boolean {
  return !!sessionStorage.getItem(PENDING_APPLY_KEY);
}

/** Re-open apply dialog after login when user originally tapped Apply. */
export function consumePendingApply(jobId: string): boolean {
  const pending = sessionStorage.getItem(PENDING_APPLY_KEY);
  if (pending !== jobId) return false;
  sessionStorage.removeItem(PENDING_APPLY_KEY);
  clearJobApplyContext();
  return true;
}
