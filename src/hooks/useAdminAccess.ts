import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { saveAuthRedirect } from "@/lib/auth-redirect";
import { toast } from "sonner";

/**
 * Gate admin-only pages. Waits for Supabase session hydration before redirecting.
 */
export function useAdminAccess() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let authResolved = false;

    async function verifyAdmin(session: Session) {
      if (cancelled || authResolved) return;

      const { data: roleData, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .eq("role", "admin")
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        toast.error("Failed to verify admin access");
        navigate("/dashboard");
        authResolved = true;
        setLoading(false);
        return;
      }

      if (!roleData) {
        toast.error("Access denied. Admin privileges required.");
        navigate("/dashboard");
        authResolved = true;
        setLoading(false);
        return;
      }

      setIsAdmin(true);
      authResolved = true;
      setLoading(false);
    }

    function redirectToAuth() {
      if (cancelled || authResolved) return;
      saveAuthRedirect();
      navigate("/auth");
      authResolved = true;
      setLoading(false);
    }

    async function handleSession(session: Session | null) {
      if (cancelled || authResolved) return;
      if (!session) {
        redirectToAuth();
        return;
      }
      await verifyAdmin(session);
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) void handleSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION" || event === "SIGNED_IN") {
        void handleSession(session);
      } else if (event === "SIGNED_OUT") {
        redirectToAuth();
      }
    });

    // If no session after hydration window, send to auth
    const timeout = window.setTimeout(async () => {
      if (authResolved || cancelled) return;
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) redirectToAuth();
    }, 800);

    return () => {
      cancelled = true;
      subscription.unsubscribe();
      window.clearTimeout(timeout);
    };
  }, [navigate]);

  return { loading, isAdmin };
}
