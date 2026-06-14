import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { saveAuthRedirect } from "@/lib/auth-redirect";
import { BarChart3, Loader2, LogOut } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import AdminUserManagement from "@/components/admin/AdminUserManagement";
import AdminJobManagement from "@/components/admin/AdminJobManagement";
import Navigation from "@/components/Navigation";

export default function Admin() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let authResolved = false;

    async function verifyAdmin(session: Session) {
      if (cancelled || authResolved) return;
      setUser(session.user);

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

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <header className="border-b border-border bg-card shadow-sm">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-foreground">Admin Panel</h1>
          <div className="flex items-center gap-2">
          <Button asChild variant="default" size="sm">
            <Link to="/admin/metrics">
              <BarChart3 className="h-4 w-4 mr-2" />
              Founder Metrics
            </Link>
          </Button>
          <Button onClick={handleSignOut} variant="outline" size="sm">
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="users" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="users">User Management</TabsTrigger>
            <TabsTrigger value="jobs">Job Listings</TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="mt-6">
            <AdminUserManagement />
          </TabsContent>

          <TabsContent value="jobs" className="mt-6">
            <AdminJobManagement />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
