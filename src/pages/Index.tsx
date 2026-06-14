import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Building2,
  UserCircle,
  Briefcase,
  Shield,
  ArrowRight,
  CheckCircle2,
  Stethoscope,
  HeartPulse,
  Leaf,
  Microscope,
  Activity,
  FileCheck,
  BadgeCheck,
  Star,
  Lock,
  Layers,
  Zap,
  Search,
  Send,
  ClipboardCheck,
  UserCheck,
  Award,
} from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import MediBricksLogo from "@/components/MediBricksLogo";
import SEO from "@/components/SEO";

const TRUST_BADGES = [
  { icon: BadgeCheck, label: "Verified Credentials" },
  { icon: FileCheck, label: "License Verification" },
  { icon: Star, label: "Hospital & Professional Ratings" },
  { icon: Lock, label: "Secure Platform" },
  { icon: Layers, label: "Multi-Specialty Coverage" },
  { icon: Zap, label: "Fast Shift Matching" },
];

const HOSPITAL_STEPS = [
  { icon: Send, title: "Post Shift", desc: "Date, role, department, rate." },
  { icon: Briefcase, title: "Receive Applications", desc: "Verified professionals apply." },
  { icon: Search, title: "Review Profiles", desc: "Credentials, ratings, experience." },
  { icon: UserCheck, title: "Select Professional", desc: "Confirm the right fit." },
  { icon: ClipboardCheck, title: "Complete Assignment", desc: "Shift fulfilled, rated." },
];

const PROFESSIONAL_STEPS = [
  { icon: Search, title: "Browse Opportunities", desc: "Filter shifts nearby." },
  { icon: Send, title: "Apply", desc: "One-tap with your verified profile." },
  { icon: UserCheck, title: "Get Selected", desc: "Hospital confirms you." },
  { icon: ClipboardCheck, title: "Complete Shift", desc: "Show up. Get paid." },
  { icon: Award, title: "Build Reputation", desc: "Collect verified ratings." },
];

const CATEGORIES = [
  { icon: Stethoscope, label: "Doctors" },
  { icon: HeartPulse, label: "Nurses" },
  { icon: Leaf, label: "AYUSH Practitioners" },
  { icon: Microscope, label: "Technicians" },
  { icon: Activity, label: "Allied Health Professionals" },
];

export default function Index() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="MediBricks — Healthcare Staffing Marketplace for Hospitals & Medical Professionals"
        description="MediBricks connects hospitals, clinics and diagnostic centres with verified doctors, nurses, AYUSH practitioners and technicians for temporary shifts and locum opportunities."
        path="/"
      />
      <Navigation />

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-secondary/5 to-primary/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,hsl(217_91%_60%/.1),transparent_50%)] pointer-events-none" />
        <div className="container mx-auto px-6 py-20 md:py-24 lg:py-28 relative z-10">
          <div className="max-w-4xl mx-auto text-center space-y-7">
            <Badge className="w-fit mx-auto shadow-md bg-gradient-to-r from-secondary to-secondary/80 text-white border-0">
              Healthcare Staffing Marketplace
            </Badge>

            <h1 className="text-3xl md:text-4xl lg:text-5xl font-semibold font-heading leading-[1.15] tracking-tight">
              <span className="bg-gradient-to-r from-primary via-primary to-secondary bg-clip-text text-transparent">
                Fill Healthcare Shifts Faster
              </span>{" "}
              <span className="bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent">
                with Verified Medical Professionals
              </span>
            </h1>

            <p className="text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
              MediBricks is the two-sided marketplace where hospitals post shifts, verified
              healthcare professionals apply, and credential checks plus two-way ratings build
              the trust both sides need.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-2">
              <Button
                size="lg"
                onClick={() => navigate("/auth")}
                className="group shadow-lg hover:shadow-xl bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary"
              >
                <Building2 className="mr-2 h-5 w-5" />
                Post a Shift
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate("/jobs")}
                className="group border-2 border-primary/20 hover:border-primary/40 hover:bg-primary/5"
              >
                <UserCircle className="mr-2 h-5 w-5" />
                Find Opportunities
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </div>
          </div>
        </div>

        {/* TRUST BADGES */}
        <div className="container mx-auto px-6 pb-16 relative z-10">
          <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {TRUST_BADGES.map((b) => (
              <div
                key={b.label}
                className="flex items-center gap-2 px-3 py-3 rounded-xl bg-card/80 border border-primary/10 shadow-sm"
              >
                <b.icon className="h-4 w-4 text-primary flex-shrink-0" />
                <span className="text-xs md:text-sm font-medium text-foreground/80 leading-tight">
                  {b.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="py-24">
        <div className="container mx-auto px-6">
          <div className="text-center mb-14 space-y-3">
            <Badge variant="secondary" className="mx-auto w-fit">Simple Process</Badge>
            <h2 className="text-3xl md:text-4xl font-semibold font-heading text-primary">
              How MediBricks Works
            </h2>
            <p className="text-base text-muted-foreground max-w-2xl mx-auto">
              Two clear workflows — one marketplace.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-6xl mx-auto">
            {/* Hospitals workflow */}
            <div className="rounded-2xl border border-primary/15 bg-card p-8 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Building2 className="h-5 w-5 text-primary" />
                </div>
                <h3 className="text-xl font-bold font-heading text-primary">For Hospitals</h3>
              </div>
              <ol className="space-y-4">
                {HOSPITAL_STEPS.map((s, i) => (
                  <li key={s.title} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="h-9 w-9 rounded-full bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center flex-shrink-0">
                        {i + 1}
                      </div>
                      {i < HOSPITAL_STEPS.length - 1 && (
                        <div className="w-px flex-1 bg-primary/15 my-1" />
                      )}
                    </div>
                    <div className="pb-2">
                      <div className="font-semibold text-foreground">{s.title}</div>
                      <div className="text-sm text-muted-foreground">{s.desc}</div>
                    </div>
                  </li>
                ))}
              </ol>
              <Button className="mt-6 w-full" onClick={() => navigate("/auth")}>
                Post a Shift <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>

            {/* Professionals workflow */}
            <div className="rounded-2xl border border-secondary/20 bg-card p-8 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-11 w-11 rounded-xl bg-secondary/10 flex items-center justify-center">
                  <UserCircle className="h-5 w-5 text-secondary" />
                </div>
                <h3 className="text-xl font-bold font-heading text-secondary">For Professionals</h3>
              </div>
              <ol className="space-y-4">
                {PROFESSIONAL_STEPS.map((s, i) => (
                  <li key={s.title} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="h-9 w-9 rounded-full bg-secondary text-white font-bold text-sm flex items-center justify-center flex-shrink-0">
                        {i + 1}
                      </div>
                      {i < PROFESSIONAL_STEPS.length - 1 && (
                        <div className="w-px flex-1 bg-secondary/20 my-1" />
                      )}
                    </div>
                    <div className="pb-2">
                      <div className="font-semibold text-foreground">{s.title}</div>
                      <div className="text-sm text-muted-foreground">{s.desc}</div>
                    </div>
                  </li>
                ))}
              </ol>
              <Button
                variant="outline"
                className="mt-6 w-full border-2 border-secondary/30 hover:bg-secondary/5"
                onClick={() => navigate("/jobs")}
              >
                Find Opportunities <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="text-center mt-8">
            <Link to="/how-it-works" className="text-sm font-semibold text-primary hover:underline">
              See the full workflow →
            </Link>
          </div>
        </div>
      </section>

      {/* PROFESSIONAL CATEGORIES */}
      <section className="py-20 bg-gradient-to-br from-primary/5 via-background to-secondary/5">
        <div className="container mx-auto px-6">
          <div className="text-center mb-12 space-y-3">
            <Badge variant="secondary" className="mx-auto w-fit">Coverage</Badge>
            <h2 className="text-3xl md:text-4xl font-semibold font-heading text-primary">
              Multi-Specialty Healthcare Talent
            </h2>
            <p className="text-base text-muted-foreground max-w-xl mx-auto">
              Every role hospitals need to keep care running.
            </p>
          </div>
          <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-5 gap-4">
            {CATEGORIES.map((c) => (
              <div
                key={c.label}
                className="flex flex-col items-center text-center gap-3 p-6 rounded-2xl bg-card border border-primary/10 shadow-sm hover:shadow-md hover:border-primary/20 transition"
              >
                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <c.icon className="h-6 w-6 text-primary" />
                </div>
                <div className="text-sm font-semibold text-foreground">{c.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOR HOSPITALS */}
      <section className="py-24">
        <div className="container mx-auto px-6">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-5">
              <Badge variant="secondary" className="w-fit">For Hospitals & Clinics</Badge>
              <h2 className="text-3xl md:text-4xl font-semibold font-heading text-primary">
                Staff your facility — without the hiring drag.
              </h2>
              <p className="text-base text-muted-foreground leading-relaxed">
                Post a shift in minutes and reach pre-verified professionals across India.
              </p>
              <ul className="space-y-3">
                {[
                  "Fill staffing gaps quickly",
                  "Access verified professionals",
                  "Review candidate profiles before confirming",
                  "Reduce hiring overhead",
                  "Flexible, on-demand staffing",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <span className="text-sm md:text-base text-foreground">{b}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3 pt-2">
                <Button onClick={() => navigate("/auth")} className="group">
                  Post a Shift
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/for-hospitals">Learn more</Link>
                </Button>
              </div>
            </div>
            <div className="rounded-3xl bg-gradient-to-br from-primary/10 to-secondary/10 border border-primary/15 p-10 shadow-sm">
              <Building2 className="h-12 w-12 text-primary mb-4" />
              <div className="text-2xl font-semibold font-heading text-primary mb-2">
                Pre-vetted talent. On your terms.
              </div>
              <p className="text-sm text-muted-foreground">
                Every professional on MediBricks goes through credential and license checks before
                their profile becomes visible to hospitals.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FOR PROFESSIONALS */}
      <section className="py-24 bg-gradient-to-br from-secondary/5 via-background to-primary/5">
        <div className="container mx-auto px-6">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="order-2 lg:order-1 rounded-3xl bg-gradient-to-br from-secondary/10 to-primary/10 border border-secondary/15 p-10 shadow-sm">
              <UserCircle className="h-12 w-12 text-secondary mb-4" />
              <div className="text-2xl font-semibold font-heading text-secondary mb-2">
                Your schedule. Your reputation.
              </div>
              <p className="text-sm text-muted-foreground">
                Pick shifts that fit your week, get rated by hospitals you work with, and grow a
                profile that earns you better opportunities.
              </p>
            </div>
            <div className="order-1 lg:order-2 space-y-5">
              <Badge variant="secondary" className="w-fit">For Healthcare Professionals</Badge>
              <h2 className="text-3xl md:text-4xl font-semibold font-heading text-primary">
                Work where and when you want.
              </h2>
              <p className="text-base text-muted-foreground leading-relaxed">
                Discover flexible locum and per-diem shifts at verified healthcare facilities.
              </p>
              <ul className="space-y-3">
                {[
                  "Flexible work opportunities",
                  "Discover shifts nearby",
                  "Build a verified professional reputation",
                  "Manage your availability",
                  "Receive ratings and reviews",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <span className="text-sm md:text-base text-foreground">{b}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3 pt-2">
                <Button onClick={() => navigate("/jobs")} className="group">
                  Browse Jobs
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/for-professionals">Create Profile</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VERIFICATION & TRUST */}
      <section className="py-24">
        <div className="container mx-auto px-6">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12 space-y-3">
              <Badge variant="secondary" className="mx-auto w-fit">Verification & Trust</Badge>
              <h2 className="text-3xl md:text-4xl font-semibold font-heading text-primary">
                Built on verification, not promises.
              </h2>
              <p className="text-base text-muted-foreground max-w-2xl mx-auto">
                Healthcare organizations need confidence in candidate quality. MediBricks builds
                that confidence into every profile on the platform.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                { icon: BadgeCheck, title: "Credential Verification", desc: "Degrees, qualifications and IDs are checked before profiles go live." },
                { icon: FileCheck, title: "License Validation", desc: "NMC, state council and specialty licenses are validated for currency." },
                { icon: Search, title: "Profile Review", desc: "Every professional profile is reviewed for completeness and accuracy." },
                { icon: Star, title: "Ratings & Reviews", desc: "Two-way ratings after every shift — hospitals rate professionals and vice versa." },
                { icon: Shield, title: "Platform Moderation", desc: "Reports are reviewed and bad actors removed from the marketplace." },
                { icon: Lock, title: "Secure & Compliant", desc: "Encrypted data, role-based access, and India-first compliance." },
              ].map((c) => (
                <div key={c.title} className="rounded-2xl bg-card border border-primary/10 p-6 shadow-sm">
                  <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                    <c.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="font-semibold text-primary mb-1">{c.title}</div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{c.desc}</p>
                </div>
              ))}
            </div>

            <div className="text-center mt-8">
              <Link to="/verification-process" className="text-sm font-semibold text-primary hover:underline">
                See how verification works →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="py-24 bg-gradient-to-br from-primary/10 via-secondary/5 to-primary/10">
        <div className="container mx-auto px-6">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <h2 className="text-3xl md:text-4xl font-semibold font-heading text-primary">
              Join the MediBricks marketplace
            </h2>
            <p className="text-base text-muted-foreground">
              Whether you're staffing a facility or looking for your next shift — get started today.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-2">
              <Button size="lg" onClick={() => navigate("/auth")} className="group">
                <Building2 className="mr-2 h-5 w-5" />
                Post a Shift
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate("/jobs")} className="group">
                <UserCircle className="mr-2 h-5 w-5" />
                Find Opportunities
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t bg-muted/30">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div className="space-y-4">
              <MediBricksLogo variant="default" size="md" ecgColor="text" />
              <p className="text-sm text-muted-foreground">
                The healthcare staffing marketplace connecting hospitals with verified medical
                professionals across India.
              </p>
            </div>
            <div>
              <h4 className="font-semibold font-heading text-primary mb-4">For Professionals</h4>
              <ul className="space-y-2 text-sm text-foreground">
                <li><Link to="/for-professionals" className="hover:text-primary">Why MediBricks</Link></li>
                <li><Link to="/jobs" className="hover:text-primary">Browse Jobs</Link></li>
                <li><Link to="/auth" className="hover:text-primary">Create Profile</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold font-heading text-primary mb-4">For Facilities</h4>
              <ul className="space-y-2 text-sm text-foreground">
                <li><Link to="/for-hospitals" className="hover:text-primary">Why MediBricks</Link></li>
                <li><Link to="/auth" className="hover:text-primary">Post a Shift</Link></li>
                <li><Link to="/verification-process" className="hover:text-primary">Verification</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold font-heading text-primary mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-foreground">
                <li><Link to="/how-it-works" className="hover:text-primary">How It Works</Link></li>
                <li><Link to="/blog" className="hover:text-primary">Blog</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t pt-8 text-center text-sm text-muted-foreground">
            <p>&copy; 2025 MediBricks. All rights reserved. Connecting Healthcare Talent.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
