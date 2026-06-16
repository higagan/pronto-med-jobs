import { getSupabase } from "./supabase.js";
import {
  HOSPITAL_JOB_SELECT,
  HospitalPublicJob,
  HospitalPublicStats,
  HospitalReview,
  PUBLIC_HOSPITAL_SELECT,
  PublicHospitalProfile,
  isUuid,
} from "../../src/lib/hospital-types.js";

export async function fetchHospitalBySlug(
  slug: string
): Promise<PublicHospitalProfile | null> {
  const supabase = getSupabase();

  // Only match id when the param is a UUID — slug strings like
  // "manipal-hospital-old-airport-road" cause a Postgres error in id.eq.
  let query = supabase.from("hospital_profiles").select(PUBLIC_HOSPITAL_SELECT);
  if (isUuid(slug)) {
    query = query.or(`slug.eq.${slug},id.eq.${slug}`);
  } else {
    query = query.eq("slug", slug);
  }

  const { data, error } = await query.eq("is_seed_data", false).maybeSingle();

  if (error) throw error;
  return (data as unknown as PublicHospitalProfile | null) ?? null;
}

export async function fetchHospitalOpenJobs(
  hospitalId: string
): Promise<HospitalPublicJob[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("job_posts")
    .select(HOSPITAL_JOB_SELECT)
    .eq("hospital_id", hospitalId)
    .eq("status", "open")
    .eq("is_seed_data", false)
    .order("shift_date", { ascending: true });

  if (error) throw error;
  return (data || []) as unknown as HospitalPublicJob[];
}

export async function fetchHospitalReviews(
  hospitalId: string
): Promise<HospitalReview[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("hospital_reviews")
    .select("id, rating, review_text, role_title, specialty, shift_completed_date, created_at")
    .eq("hospital_id", hospitalId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) throw error;
  return (data || []) as unknown as HospitalReview[];
}

export async function fetchHospitalStats(
  hospitalId: string,
  reviews: HospitalReview[]
): Promise<HospitalPublicStats> {
  const supabase = getSupabase();

  const [openRes, closedRes, appsRes] = await Promise.all([
    supabase
      .from("job_posts")
      .select("id", { count: "exact", head: true })
      .eq("hospital_id", hospitalId)
      .eq("status", "open"),
    supabase
      .from("job_posts")
      .select("id", { count: "exact", head: true })
      .eq("hospital_id", hospitalId)
      .eq("status", "closed"),
    supabase
      .from("applications")
      .select("professional_id, status, created_at, job_posts!inner(hospital_id)")
      .eq("job_posts.hospital_id", hospitalId),
  ]);

  const openJobs = openRes.count ?? 0;
  const completedShifts = closedRes.count ?? 0;

  const apps = (appsRes.data || []) as Array<{
    professional_id: string;
    status: string;
    created_at: string;
  }>;

  const uniqueProfessionals = new Set(apps.map((a) => a.professional_id));
  const acceptedApps = apps.filter((a) => a.status === "accepted");
  const acceptedProfessionals = new Set(acceptedApps.map((a) => a.professional_id));

  const professionalAppCounts = new Map<string, number>();
  for (const app of acceptedApps) {
    professionalAppCounts.set(
      app.professional_id,
      (professionalAppCounts.get(app.professional_id) || 0) + 1
    );
  }
  const repeatCount = [...professionalAppCounts.values()].filter((c) => c > 1).length;
  const repeatProfessionalRate =
    acceptedProfessionals.size > 0
      ? Math.round((repeatCount / acceptedProfessionals.size) * 100)
      : null;

  const reviewCount = reviews.length;
  const averageRating =
    reviewCount > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
      : null;

  return {
    openJobs,
    completedShifts,
    reviewCount,
    averageRating,
    activeProfessionals: acceptedProfessionals.size,
    professionalsWorkedWith: uniqueProfessionals.size,
    repeatProfessionalRate,
    averageFillTimeHours: null,
  };
}

export async function fetchHospitalSlugs(): Promise<string[]> {
  const supabase = getSupabase();
  const { data } = await supabase
    .from("hospital_profiles")
    .select("slug")
    .not("slug", "is", null);
  return (data || []).map((row) => row.slug as string).filter(Boolean);
}
