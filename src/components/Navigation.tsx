import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, Loader2, Plus } from "lucide-react";
import MediBricksLogo from "@/components/MediBricksLogo";
import { useNavAuth } from "@/hooks/useNavAuth";
import {
  HOSPITAL_NAV_LINKS,
  PROFESSIONAL_NAV_LINKS,
  PUBLIC_NAV_LINKS,
  ONBOARDING_ALLOWED_PATHS,
  getLogoHome,
  type NavItem,
  type AppRole,
} from "@/lib/nav-config";
import { NavLinkItem } from "@/components/navigation/NavLinkItem";
import { UserMenu } from "@/components/navigation/UserMenu";

function resolveNavLinks(role: AppRole | null): NavItem[] {
  if (role === "hospital") return HOSPITAL_NAV_LINKS;
  if (role === "professional" || role === "admin") return PROFESSIONAL_NAV_LINKS;
  return PUBLIC_NAV_LINKS;
}

export default function Navigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const { loading, user, role, displayName, avatarUrl, hospitalSlug, needsOnboarding } =
    useNavAuth();

  const isAuthed = !!user && !!role && !needsOnboarding;
  const logoHome = getLogoHome(role, isAuthed);
  const navLinks = needsOnboarding ? [] : resolveNavLinks(role);
  const isHospital = role === "hospital" && isAuthed;

  useEffect(() => {
    if (loading || !needsOnboarding) return;
    if (ONBOARDING_ALLOWED_PATHS.has(location.pathname)) return;
    navigate("/complete-profile", { replace: true });
  }, [loading, needsOnboarding, location.pathname, navigate]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <nav className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur-xl shadow-md border-primary/10">
      <div className="container mx-auto px-6 py-4 flex items-center justify-between gap-4">
        <div
          className="flex items-center gap-3 cursor-pointer flex-shrink-0"
          onClick={() => navigate(needsOnboarding ? "/complete-profile" : logoHome)}
        >
          <MediBricksLogo variant="default" size="md" />
        </div>

        {!needsOnboarding && (
          <div className="hidden lg:flex items-center gap-1">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground mx-2" />
            ) : (
              <>
                {navLinks.map((item) => (
                  <NavLinkItem key={item.to + item.label} item={item} />
                ))}
                {isHospital && (
                  <Button
                    size="sm"
                    className="ml-2 bg-gradient-to-r from-primary to-primary/90 font-semibold shadow-md"
                    onClick={() => navigate("/dashboard?action=post-shift")}
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    Post Shift
                  </Button>
                )}
              </>
            )}
          </div>
        )}

        <div className="flex items-center gap-2">
          {loading ? (
            <div className="w-24 h-9 flex items-center justify-center">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          ) : needsOnboarding ? (
            <Button
              onClick={() => navigate("/complete-profile")}
              size="default"
              className="bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-md font-semibold"
            >
              Complete your profile
            </Button>
          ) : isAuthed && displayName && role ? (
            <UserMenu
              displayName={displayName}
              avatarUrl={avatarUrl}
              role={role}
              hospitalSlug={hospitalSlug}
            />
          ) : (
            <Button
              onClick={() => navigate("/auth")}
              size="default"
              className="bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-md hover:shadow-lg font-semibold"
            >
              Get Started
            </Button>
          )}
          {!needsOnboarding && (
            <button
              className="lg:hidden p-2 rounded-md hover:bg-primary/5"
              onClick={() => setOpen((s) => !s)}
              aria-label="Toggle menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
        </div>
      </div>

      {open && !needsOnboarding && (
        <div className="lg:hidden border-t border-primary/10 bg-card">
          <div className="container mx-auto px-6 py-4 flex flex-col gap-1">
            {navLinks.map((item) => (
              <NavLinkItem
                key={item.to + item.label}
                item={item}
                onClick={() => setOpen(false)}
                className="py-3"
              />
            ))}
            {isHospital && (
              <Button
                onClick={() => {
                  setOpen(false);
                  navigate("/dashboard?action=post-shift");
                }}
                className="mt-2 w-full bg-gradient-to-r from-primary to-primary/90 font-semibold"
              >
                <Plus className="mr-2 h-4 w-4" />
                Post Shift
              </Button>
            )}
            {!isAuthed && (
              <Button
                onClick={() => {
                  setOpen(false);
                  navigate("/auth");
                }}
                className="mt-3 w-full bg-gradient-to-r from-primary to-primary/90 font-semibold"
              >
                Get Started
              </Button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
