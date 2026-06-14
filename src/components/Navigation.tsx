import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import MediBricksLogo from "@/components/MediBricksLogo";

const NAV_LINKS = [
  { to: "/for-hospitals", label: "For Hospitals" },
  { to: "/for-professionals", label: "For Professionals" },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/verification-process", label: "Verification" },
  { to: "/jobs", label: "Browse Jobs" },
];

export default function Navigation() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur-xl shadow-md border-primary/10">
      <div className="container mx-auto px-6 py-4 flex items-center justify-between gap-4">
        <div
          className="flex items-center gap-3 cursor-pointer flex-shrink-0"
          onClick={() => navigate("/")}
        >
          <MediBricksLogo variant="default" size="md" />
        </div>

        <div className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="px-3 py-2 text-sm font-semibold text-foreground/80 hover:text-primary transition-colors rounded-md hover:bg-primary/5"
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => navigate("/auth")}
            size="default"
            className="bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-md hover:shadow-lg font-semibold"
          >
            Get Started
          </Button>
          <button
            className="lg:hidden p-2 rounded-md hover:bg-primary/5"
            onClick={() => setOpen((s) => !s)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-primary/10 bg-card">
          <div className="container mx-auto px-6 py-4 flex flex-col gap-1">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className="px-3 py-3 text-sm font-semibold text-foreground/80 hover:text-primary rounded-md hover:bg-primary/5"
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
}
