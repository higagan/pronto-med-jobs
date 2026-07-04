/**
 * Apply gate — one rule for everyone.
 *
 * A professional can apply when the fields a hospital needs to act on an
 * application are present: name, phone, specialization. No percentage, no
 * bypass paths: new signups and returning users pass through the same check,
 * and blocked users are told exactly which fields are missing.
 */

export interface ApplyGateProfile {
  full_name?: string | null;
  phone?: string | null;
}

export interface ApplyGateProfessional {
  specialization?: string | null;
}

const filled = (v: string | null | undefined) => !!v && v.toString().trim() !== "";

/** Human-readable labels of the required fields that are still empty. */
export function getMissingApplyFields(
  profile: ApplyGateProfile | null | undefined,
  professional: ApplyGateProfessional | null | undefined,
): string[] {
  const missing: string[] = [];
  if (!filled(profile?.full_name)) missing.push("full name");
  if (!filled(profile?.phone)) missing.push("phone number");
  if (!filled(professional?.specialization)) missing.push("specialization");
  return missing;
}

/** "your phone number" / "your full name and phone number" / "…, … and …" */
export function describeMissingApplyFields(missing: string[]): string {
  if (missing.length === 0) return "";
  if (missing.length === 1) return `your ${missing[0]}`;
  return `your ${missing.slice(0, -1).join(", ")} and ${missing[missing.length - 1]}`;
}

export function canApply(missing: string[] | null): boolean {
  return missing !== null && missing.length === 0;
}
