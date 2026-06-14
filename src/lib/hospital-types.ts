import { SITE_URL } from "./job-constants.js";

export type HospitalType =
  | "hospital"
  | "clinic"
  | "diagnostic_centre"
  | "wellness_centre";

export const HOSPITAL_TYPE_LABELS: Record<HospitalType, string> = {
  hospital: "Hospital",
  clinic: "Clinic",
  diagnostic_centre: "Diagnostic Centre",
  wellness_centre: "Wellness Centre",
};

export interface PublicHospitalProfile {
  id: string;
  slug: string | null;
  hospital_name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  hospital_type: HospitalType;
  logo_url: string | null;
  website: string | null;
  phone: string | null;
  mission: string | null;
  specialties: string[];
  departments: string[];
  nabh_accredited: boolean;
  certifications: string[];
  is_verified: boolean;
  years_in_operation: number | null;
  awards: string[];
  created_at: string | null;
}

export interface HospitalReview {
  id: string;
  rating: number;
  review_text: string;
  role_title: string;
  specialty: string | null;
  shift_completed_date: string | null;
  created_at: string;
}

export interface HospitalPublicJob {
  id: string;
  slug: string | null;
  title: string;
  department: string;
  description: string;
  shift_date: string;
  shift_start_time: string;
  shift_end_time: string;
  required_specialization: string;
  compensation: number | null;
}

export interface HospitalPublicStats {
  openJobs: number;
  completedShifts: number;
  reviewCount: number;
  averageRating: number | null;
  activeProfessionals: number;
  professionalsWorkedWith: number;
  repeatProfessionalRate: number | null;
  averageFillTimeHours: number | null;
}

export const PUBLIC_HOSPITAL_SELECT = `
  id,
  slug,
  hospital_name,
  address,
  city,
  state,
  description,
  latitude,
  longitude,
  hospital_type,
  logo_url,
  website,
  phone,
  mission,
  specialties,
  departments,
  nabh_accredited,
  certifications,
  is_verified,
  years_in_operation,
  awards,
  created_at
`;

export const HOSPITAL_JOB_SELECT = `
  id,
  slug,
  title,
  department,
  description,
  shift_date,
  shift_start_time,
  shift_end_time,
  required_specialization,
  compensation
`;

export function hospitalPublicPath(slug: string): string {
  return `/hospitals/${slug}`;
}

export function hospitalPublicUrl(slug: string): string {
  return `${SITE_URL}${hospitalPublicPath(slug)}`;
}

export function formatHospitalType(type: HospitalType): string {
  return HOSPITAL_TYPE_LABELS[type] ?? "Hospital";
}

/** True when value looks like a UUID (for id fallback lookups). */
export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
