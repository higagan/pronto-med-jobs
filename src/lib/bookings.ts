import { supabase } from "@/integrations/supabase/client";

/**
 * apply → hospital accepts (an offer) → professional confirms → shift filled.
 * All status changes go through database functions, which keep the application
 * and the shift in step. See 20261217120000_shift_booking_flow.sql.
 */
export type ApplicationAction = "accept" | "reject" | "confirm" | "withdraw";
export type ShiftStatus = "open" | "filled" | "closed";

export type BookingState =
  | "pending"
  | "offered"
  | "booked"
  | "rejected"
  | "withdrawn";

type ApplicationLike = {
  status: string | null;
  confirmed_at?: string | null;
  status_reason?: string | null;
};

export function getBookingState(app: ApplicationLike): BookingState {
  if (app.status === "accepted") return app.confirmed_at ? "booked" : "offered";
  if (app.status === "rejected" || app.status === "withdrawn") return app.status;
  return "pending";
}

/** Turned away only because the shift filled or closed, so can be picked if it reopens. */
export function canBeReconsidered(app: ApplicationLike): boolean {
  return (
    app.status === "rejected" &&
    (app.status_reason === "shift_filled" || app.status_reason === "shift_closed")
  );
}

/** Email the other side. Never blocks or fails the action that triggered it. */
function notify(body: Record<string, string>) {
  supabase.functions
    .invoke("send-notification", { body })
    .then(({ error }) => {
      if (error) console.error("Notification failed:", error);
    })
    .catch((error) => console.error("Notification failed:", error));
}

export function notifyNewApplication(applicationId: string) {
  notify({ type: "new_application", applicationId });
}

export async function transitionApplication(
  applicationId: string,
  action: ApplicationAction,
): Promise<void> {
  const { error } = await supabase.rpc("transition_application", {
    p_application_id: applicationId,
    p_action: action,
  });
  if (error) throw new Error(error.message);
  notify({ type: "application_status_changed", applicationId });
}

export async function setShiftStatus(jobId: string, status: ShiftStatus): Promise<void> {
  const { error } = await supabase.rpc("set_shift_status", {
    p_job_id: jobId,
    p_status: status,
  });
  if (error) throw new Error(error.message);
  if (status !== "open") notify({ type: "shift_status_changed", jobId });
}

export type BookingContact = {
  hospital_name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
};

/** Hospital contact. The database returns it only to the booked professional. */
export async function fetchBookingContact(applicationId: string): Promise<BookingContact | null> {
  const { data, error } = await supabase.rpc("get_booking_contact", {
    p_application_id: applicationId,
  });
  if (error) throw new Error(error.message);
  return (data?.[0] as BookingContact | undefined) ?? null;
}
