/** Job context preserved when user taps Apply while logged out. */

export type JobApplyContext = {
  id: string;
  slug: string | null;
  title: string;
  hospitalName: string;
  compensation: number | null;
  shiftDate: string;
};

const JOB_APPLY_CONTEXT_KEY = "mb_job_apply_context";

export function jobToApplyContext(job: {
  id: string;
  slug?: string | null;
  title: string;
  hospital_profiles?: { hospital_name?: string } | null;
  compensation?: number | null;
  shift_date: string;
}): JobApplyContext {
  return {
    id: job.id,
    slug: job.slug ?? null,
    title: job.title,
    hospitalName: job.hospital_profiles?.hospital_name ?? "Hospital",
    compensation: job.compensation ?? null,
    shiftDate: job.shift_date,
  };
}

export function saveJobApplyContext(job: JobApplyContext) {
  sessionStorage.setItem(JOB_APPLY_CONTEXT_KEY, JSON.stringify(job));
}

export function getJobApplyContext(): JobApplyContext | null {
  try {
    const raw = sessionStorage.getItem(JOB_APPLY_CONTEXT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as JobApplyContext;
    if (!parsed?.id || !parsed?.title) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearJobApplyContext() {
  sessionStorage.removeItem(JOB_APPLY_CONTEXT_KEY);
}

export function hasJobApplyContext(): boolean {
  return getJobApplyContext() !== null;
}
