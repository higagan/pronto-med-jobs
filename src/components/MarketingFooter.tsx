import { Link, useNavigate } from "react-router-dom";
import MediBricksLogo from "@/components/MediBricksLogo";
import { FOOTER_SHOW_BLOG, SITE_NAME } from "@/lib/brand";
import { navigateToPostShiftAuth } from "@/lib/post-shift-nav";

export default function MarketingFooter() {
  const navigate = useNavigate();

  return (
    <footer className="border-t border-border bg-card">
      <div className="container mx-auto px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-10">
          <div className="space-y-4">
            <MediBricksLogo variant="default" size="md" showPulse />
            <p className="text-sm text-muted-foreground leading-relaxed">
              Healthcare marketplace for Indian hospitals — connecting facilities with
              healthcare professionals.
            </p>
          </div>
          <div>
            <h4 className="font-heading font-semibold text-foreground mb-4 text-sm">
              For professionals
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/for-professionals" className="hover:text-foreground">Why MediBrick</Link></li>
              <li><Link to="/jobs" className="hover:text-foreground">Browse jobs</Link></li>
              <li><Link to="/auth?intent=profile" className="hover:text-foreground">Create profile</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-heading font-semibold text-foreground mb-4 text-sm">
              For facilities
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/for-hospitals" className="hover:text-foreground">Why MediBrick</Link></li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateToPostShiftAuth(navigate)}
                  className="hover:text-foreground"
                >
                  Post a shift
                </button>
              </li>
              <li><Link to="/verification-process" className="hover:text-foreground">Verification</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-heading font-semibold text-foreground mb-4 text-sm">Company</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/how-it-works" className="hover:text-foreground">How it works</Link></li>
              <li><Link to="/terms" className="hover:text-foreground">Terms</Link></li>
              <li><Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
              {FOOTER_SHOW_BLOG && (
                <li><Link to="/blog" className="hover:text-foreground">Blog</Link></li>
              )}
            </ul>
          </div>
        </div>
        <div className="border-t border-border pt-8 text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} {SITE_NAME}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
