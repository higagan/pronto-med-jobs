import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import MarketingFooter from "@/components/MarketingFooter";
import SEO from "@/components/SEO";

const STEPS = [
  { n: "01", title: "You submit your credentials", desc: "Professionals add their registration number and upload a supporting document from their dashboard. It's optional, and you can apply for shifts without it." },
  { n: "02", title: "Our team reviews them", desc: "Someone at MediBrick checks what you sent. If something is missing or unclear, we tell you what to fix and you can resubmit." },
  { n: "03", title: "You get a Verified badge", desc: "Hospitals see it on every application you send. Only MediBrick can grant it, and changing your registration number or document removes it until we've looked again." },
  { n: "04", title: "Hospitals see the status", desc: "Every applicant is marked Verified or Unverified. Unverified means we haven't approved that person's credentials." },
  { n: "05", title: "Your documents stay private", desc: "Only you and the MediBrick team can open what you upload. Hospitals see the badge, not the document." },
  { n: "06", title: "Hospitals still do their checks", desc: "A badge doesn't replace a facility's own checks. Confirm identity and registration before the shift starts." },
];

export default function VerificationProcess() {
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="How Verification Works on MediBrick"
        description="What the Verified badge on MediBrick means, how professionals get one, and what hospitals should still check."
        path="/verification-process"
      />
      <Navigation />

      <section className="border-b border-border hero-marketplace">
        <div className="container mx-auto px-6 py-16 md:py-24 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-secondary mb-4">
            Verification & trust
          </p>
          <h1 className="font-heading font-extrabold text-foreground leading-tight mb-5">
            What the Verified badge means.
          </h1>
          <p className="text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl">
            A badge means our team has reviewed the registration details and document a
            professional sent us. Not everyone on MediBrick has one, and we always show who does.
          </p>
        </div>
      </section>

      <section className="py-20 md:py-28">
        <div className="container mx-auto px-6 max-w-5xl">
          <div className="mb-10 max-w-xl">
            <h2 className="font-heading font-bold text-foreground">How it works</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-[14px] border border-border bg-card p-6">
                <span className="font-mono-data text-xs text-muted-foreground">{s.n}</span>
                <h3 className="mt-2 font-medium text-foreground text-sm mb-1">{s.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 md:py-28 bg-foreground text-background border-t border-border">
        <div className="container mx-auto px-6 max-w-3xl text-center space-y-6">
          <h2 className="font-heading font-bold text-background">
            Ready to get verified?
          </h2>
          <p className="text-background/70 leading-relaxed">
            Submit your registration and document from your dashboard. You can apply for shifts
            while we review them.
          </p>
          <Link
            to="/dashboard"
            className="inline-block text-sm font-medium text-background/80 hover:text-background transition-colors"
          >
            Go to your dashboard →
          </Link>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
