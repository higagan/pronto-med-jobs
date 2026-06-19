import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Building2, UserCircle } from "lucide-react";
import Navigation from "@/components/Navigation";
import SEO from "@/components/SEO";
import { navigateToPostShiftAuth } from "@/lib/post-shift-nav";

const HOSPITAL = [
  ["Post Shift", "Date, role, department, rate — published in minutes."],
  ["Receive Applications", "Verified professionals in your area apply."],
  ["Review Profiles", "Compare credentials, experience and ratings."],
  ["Select Professional", "Confirm the candidate that fits your need."],
  ["Complete Assignment", "Shift fulfilled, then rate the professional."],
];

const PROFESSIONAL = [
  ["Browse Opportunities", "Filter shifts by location, role and date."],
  ["Apply", "Send your verified profile with one tap."],
  ["Get Selected", "Hospital confirms you for the shift."],
  ["Complete Shift", "Show up, deliver care, get paid."],
  ["Build Reputation", "Collect verified ratings that unlock better shifts."],
];

function Workflow({ title, color, items, icon: Icon }: any) {
  return (
    <div className="rounded-2xl border border-primary/15 bg-card p-8 shadow-sm">
      <div className="flex items-center gap-3 mb-6">
        <div className={`h-11 w-11 rounded-xl ${color === "primary" ? "bg-primary/10" : "bg-secondary/10"} flex items-center justify-center`}>
          <Icon className={`h-5 w-5 ${color === "primary" ? "text-primary" : "text-secondary"}`} />
        </div>
        <h2 className={`text-xl font-bold font-heading ${color === "primary" ? "text-primary" : "text-secondary"}`}>{title}</h2>
      </div>
      <ol className="space-y-5">
        {items.map(([t, d]: [string, string], i: number) => (
          <li key={t} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className={`h-9 w-9 rounded-full ${color === "primary" ? "bg-primary text-primary-foreground" : "bg-secondary text-white"} font-bold text-sm flex items-center justify-center`}>
                {i + 1}
              </div>
              {i < items.length - 1 && <div className="w-px flex-1 bg-primary/15 my-1" />}
            </div>
            <div className="pb-2">
              <div className="font-semibold text-foreground">{t}</div>
              <div className="text-sm text-muted-foreground">{d}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function HowItWorks() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="How MediBricks Works — Healthcare Staffing Marketplace"
        description="MediBricks is a two-sided marketplace. Hospitals post shifts. Verified professionals apply. Both sides rate each other after every assignment. Here's the full workflow."
        path="/how-it-works"
      />
      <Navigation />

      <section className="bg-gradient-to-br from-primary/5 via-background to-secondary/5 py-20">
        <div className="container mx-auto px-6 max-w-4xl text-center space-y-4">
          <Badge variant="secondary" className="mx-auto w-fit">How It Works</Badge>
          <h1 className="text-3xl md:text-5xl font-semibold font-heading text-primary leading-tight">
            A marketplace built for healthcare staffing.
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
            Two workflows that meet in the middle — hospitals on one side, verified professionals
            on the other, with credentialing and ratings holding it all together.
          </p>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-6 max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Workflow title="For Hospitals" color="primary" icon={Building2} items={HOSPITAL} />
          <Workflow title="For Professionals" color="secondary" icon={UserCircle} items={PROFESSIONAL} />
        </div>

        <div className="text-center mt-12 flex flex-wrap gap-3 justify-center">
          <Button size="lg" onClick={() => navigateToPostShiftAuth(navigate)} className="group">
            <Building2 className="mr-2 h-5 w-5" />
            Post a Shift
            <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </Button>
          <Button size="lg" variant="outline" onClick={() => navigate("/jobs")}>
            <UserCircle className="mr-2 h-5 w-5" />
            Browse Jobs
          </Button>
        </div>
      </section>
    </div>
  );
}
