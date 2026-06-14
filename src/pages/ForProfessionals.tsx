import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, UserCircle, CheckCircle2 } from "lucide-react";
import Navigation from "@/components/Navigation";
import SEO from "@/components/SEO";

const BENEFITS = [
  { title: "Flexible work opportunities", desc: "Pick shifts that fit your schedule — locum, per-diem, weekends, nights." },
  { title: "Discover shifts nearby", desc: "Location-aware job discovery surfaces facilities close to you." },
  { title: "Build professional reputation", desc: "Verified ratings and reviews after every shift you complete." },
  { title: "Manage availability", desc: "Set when you're open to work and let opportunities come to you." },
  { title: "Ratings and reviews", desc: "Transparent two-way ratings keep the marketplace honest for everyone." },
];

export default function ForProfessionals() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="For Healthcare Professionals — Find Shifts on MediBricks"
        description="Find flexible, verified healthcare shifts on MediBricks. Doctors, nurses, AYUSH practitioners and technicians across India can browse, apply, and build their professional reputation."
        path="/for-professionals"
      />
      <Navigation />

      <section className="bg-gradient-to-br from-secondary/10 via-background to-primary/5 py-20">
        <div className="container mx-auto px-6 max-w-4xl text-center space-y-5">
          <Badge variant="secondary" className="mx-auto w-fit">For Healthcare Professionals</Badge>
          <h1 className="text-3xl md:text-5xl font-semibold font-heading text-primary leading-tight">
            Flexible healthcare shifts at verified facilities.
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
            Browse opportunities, apply in one tap, and build a reputation that opens doors —
            all on a marketplace built for medical professionals.
          </p>
          <div className="flex flex-wrap gap-3 justify-center pt-2">
            <Button size="lg" onClick={() => navigate("/jobs")} className="group">
              <UserCircle className="mr-2 h-5 w-5" />
              Browse Jobs
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/auth">Create Profile</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-6 max-w-5xl">
          <div className="text-center mb-12 space-y-2">
            <h2 className="text-2xl md:text-3xl font-semibold font-heading text-primary">
              Why professionals choose MediBricks
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {BENEFITS.map((b) => (
              <div key={b.title} className="rounded-2xl bg-card border border-primary/10 p-6 shadow-sm">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0 mt-1" />
                  <div>
                    <div className="font-semibold text-primary mb-1">{b.title}</div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{b.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center mt-10">
            <Button size="lg" onClick={() => navigate("/auth")}>Create Profile</Button>
          </div>
        </div>
      </section>
    </div>
  );
}
