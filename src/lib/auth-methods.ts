import { supabase } from "@/integrations/supabase/client";

/** Shared phone normalization and auth helpers for sheets + /auth page. */

export function normalizePhoneNumber(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const cleaned = trimmed.startsWith("+")
    ? "+" + trimmed.slice(1).replace(/[^\d]/g, "")
    : trimmed.replace(/[^\d]/g, "");

  if (!cleaned.startsWith("+") && cleaned.length === 10) {
    return `+91${cleaned}`;
  }

  if (!cleaned.startsWith("+") && cleaned.length > 10) {
    return `+${cleaned}`;
  }

  return cleaned;
}

export function isLikelyE164(value: string): boolean {
  return /^\+\d{10,15}$/.test(value);
}

export function storeAuthMethod(method: string) {
  sessionStorage.setItem("mb_auth_method", method);
}

export function consumeAuthMethod(): string {
  const stored = sessionStorage.getItem("mb_auth_method");
  if (stored) sessionStorage.removeItem("mb_auth_method");
  return stored || "unknown";
}

export type EmailAuthResult =
  | { status: "signed_in"; userId: string; isNew: boolean }
  | { status: "confirm_email" };

const WRONG_PASSWORD =
  "That password doesn't match this email. Try again, reset your password, or use Google if that's how you signed up.";

/**
 * One form for signing in and signing up: try to sign in, and create the
 * account only when the email is new.
 *
 * For an email that already has an account, Supabase's signUp reports success
 * with an empty identities list instead of an error. Without checking that, a
 * wrong password looked like "check your email" for a message never sent.
 */
export async function continueWithEmail(email: string, password: string): Promise<EmailAuthResult> {
  const emailRedirectTo = `${window.location.origin}/auth`;

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (!error && data.user) return { status: "signed_in", userId: data.user.id, isNew: false };

  if (error?.code === "email_not_confirmed" || /not confirmed/i.test(error?.message ?? "")) {
    await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo } });
    return { status: "confirm_email" };
  }
  // Anything but bad credentials (rate limit, network) is not a reason to sign up.
  if (error && error.code !== "invalid_credentials" && !/invalid login credentials/i.test(error.message)) {
    throw error;
  }

  const { data: created, error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo },
  });
  if (signUpError) {
    if (signUpError.code === "user_already_exists" || /already registered/i.test(signUpError.message)) {
      throw new Error(WRONG_PASSWORD);
    }
    if (signUpError.code === "weak_password" || /password should/i.test(signUpError.message)) {
      throw new Error(
        `We couldn't sign you in with that password. If you're new here, choose a stronger one. ${signUpError.message}`,
      );
    }
    throw signUpError;
  }
  if (created.user?.identities?.length === 0) throw new Error(WRONG_PASSWORD);
  if (created.session && created.user) {
    return { status: "signed_in", userId: created.user.id, isNew: true };
  }
  return { status: "confirm_email" };
}
