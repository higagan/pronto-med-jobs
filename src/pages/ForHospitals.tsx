import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Building2, CheckCircle2 } from "lucide-react";
import Navigation from "@/components/Navigation";
import SEO from "@/components/SEO";
import { navigateToPostShiftAuth } from "@/lib/post-shift-nav";

const BENEFITS = [
  { title: "Fill staffing gaps quickly", desc: "Post a shift and start receiving applications from verified professionals within hours." },
  { title: "Access verified professionals", desc: "Every doctor, nurse and technician has cleared credential and license checks." },
  { title: "Review candidate profiles", desc: "Compare experience, specialties, ratings and reviews before confirming." },
  { title: "Reduce hiring overhead", desc: "Skip agencies and long contracts — staff per-shift, per-day or per-week." },
  { title: "Flexible staffing", desc: "Cover leaves, surges and seasonal demand without committing to full-time hires." },
];

export default function ForHospitals() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="For Hospitals & Clinics — Post Shifts on MediBricks"
        description="Post healthcare shifts on MediBricks and access verified doctors, nurses, AYUSH practitioners and technicians across India. Fill staffing gaps fast, on your terms."
        path="/for-hospitals"
      />
      <Navigation />

      <section className="bg-gradient-to-br from-primary/10 via-background to-secondary/5 py-20">
        <div className="container mx-auto px-6 max-w-4xl text-center space-y-5">
          <Badge variant="secondary" className="mx-auto w-fit">For Hospitals & Clinics</Badge>
          <h1 className="text-3xl md:text-5xl font-semibold font-heading text-primary leading-tight">
            Staff your facility with verified healthcare professionals.
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
            MediBricks gives hospitals, clinics and diagnostic centres a faster, cleaner way to
            fill shifts — without agency overhead or hiring drag.
          </p>
          <div className="flex flex-wrap gap-3 justify-center pt-2">
            <Button size="lg" onClick={() => navigateToPostShiftAuth(navigate)} className="group">
              <Building2 className="mr-2 h-5 w-5" />
              Post a Shift
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/how-it-works">How it works</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-6 max-w-5xl">
          <div className="text-center mb-12 space-y-2">
            <h2 className="text-2xl md:text-3xl font-semibold font-heading text-primary">
              Why hospitals choose MediBricks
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
            <Button size="lg" onClick={() => navigateToPostShiftAuth(navigate)}>Post a Shift</Button>
          </div>
        </div>
      </section>
    </div>
  );
}
