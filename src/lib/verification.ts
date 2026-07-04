import { supabase } from "@/integrations/supabase/client";

export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";

export const VERIFICATION_META: Record<
  VerificationStatus,
  { label: string; tone: "muted" | "warning" | "success" | "destructive"; description: string }
> = {
  unverified: {
    label: "Not verified",
    tone: "muted",
    description: "Submit your credentials to earn a verified badge hospitals trust.",
  },
  pending: {
    label: "Under review",
    tone: "warning",
    description: "We're reviewing your credentials. This usually takes 1–2 business days.",
  },
  verified: {
    label: "Verified",
    tone: "success",
    description: "Your credentials are verified. Hospitals see your verified badge.",
  },
  rejected: {
    label: "Needs attention",
    tone: "destructive",
    description: "We couldn't verify your last submission. Update your details and resubmit.",
  },
};

export function normalizeVerificationStatus(value: unknown): VerificationStatus {
  return value === "pending" || value === "verified" || value === "rejected"
    ? value
    : "unverified";
}

const BUCKET = "verification-docs";

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // matches bucket file_size_limit
const ALLOWED_DOCUMENT_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

/** Returns a user-facing error, or null if the file is acceptable. */
export function validateVerificationDocument(file: File): string | null {
  if (file.size > MAX_DOCUMENT_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `File is ${mb} MB — the limit is 10 MB. Try a photo or compressed PDF.`;
  }
  // Some platforms report an empty type for HEIC etc.; fall back to extension.
  if (file.type && !ALLOWED_DOCUMENT_TYPES.has(file.type)) {
    return "Upload a PDF or an image (JPG, PNG, WebP, HEIC).";
  }
  if (!file.type) {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!["pdf", "jpg", "jpeg", "png", "webp", "heic", "heif"].includes(ext)) {
      return "Upload a PDF or an image (JPG, PNG, WebP, HEIC).";
    }
  }
  return null;
}

/** Upload a credential document to the user's private folder, returning its storage path. */
export async function uploadVerificationDocument(userId: string, file: File): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "pdf";
  const path = `${userId}/license-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    upsert: true,
    contentType: file.type || undefined,
  });
  if (error) throw error;
  return path;
}

/** Submit credentials for review. The DB trigger stamps verification_submitted_at. */
export async function submitVerification(
  userId: string,
  licenseNumber: string,
  documentPath: string
): Promise<void> {
  const { error } = await supabase
    .from("professional_profiles")
    .update({
      license_number: licenseNumber,
      verification_document_url: documentPath,
      verification_status: "pending",
    })
    .eq("user_id", userId);
  if (error) throw error;
}

/**
 * Withdraw a pending submission so the user can fix a mistake without
 * waiting for a rejection. The DB trigger permits owner pending → unverified.
 */
export async function withdrawVerificationSubmission(userId: string): Promise<void> {
  const { data, error } = await supabase
    .from("professional_profiles")
    .update({ verification_status: "unverified" })
    .eq("user_id", userId)
    .eq("verification_status", "pending")
    .select("id");
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error("This submission can no longer be withdrawn.");
  }
}

export interface PendingVerification {
  profile_id: string;
  user_id: string;
  full_name: string | null;
  specialization: string | null;
  experience_years: number | null;
  license_number: string | null;
  verification_document_url: string | null;
  verification_submitted_at: string | null;
}

export async function listPendingVerifications(): Promise<PendingVerification[]> {
  const { data, error } = await supabase.rpc("list_pending_verifications");
  if (error) throw error;
  return (data ?? []) as PendingVerification[];
}

export async function reviewVerification(
  profileId: string,
  approve: boolean,
  notes?: string
): Promise<void> {
  const { error } = await supabase.rpc("review_professional_verification", {
    p_profile_id: profileId,
    p_approve: approve,
    p_notes: notes ?? undefined,
  });
  if (error) throw error;
}

/** Short-lived signed URL so an admin can view a private credential document. */
export async function signedDocumentUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, 60 * 5);
  if (error) return null;
  return data?.signedUrl ?? null;
}
