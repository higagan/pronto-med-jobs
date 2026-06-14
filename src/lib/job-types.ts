export interface HospitalProfileSummary {
  hospital_name: string;
  city: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  slug?: string | null;
}

export interface PublicJobPost {
  id: string;
  slug: string;
  title: string;
  department: string;
  description: string;
  shift_date: string;
  shift_start_time: string;
  shift_end_time: string;
  required_specialization: string;
  compensation: number | null;
  status: string;
  created_at: string | null;
  hospital_profiles: HospitalProfileSummary;
}

export const PUBLIC_JOB_SELECT = `
  id,
  slug,
  title,
  department,
  description,
  shift_date,
  shift_start_time,
  shift_end_time,
  required_specialization,
  compensation,
  status,
  created_at,
  hospital_profiles (
    hospital_name,
    city,
    address,
    latitude,
    longitude,
    slug
  )
`;
