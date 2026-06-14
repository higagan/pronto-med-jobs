import { Badge } from "@/components/ui/badge";
import { BadgeCheck, FileCheck, Search, Star, Shield, Lock } from "lucide-react";
import Navigation from "@/components/Navigation";
import SEO from "@/components/SEO";

const STEPS = [
  { icon: BadgeCheck, title: "Credential Verification", desc: "Degrees, qualifications and identity documents are checked before any professional profile becomes visible to hospitals." },
  { icon: FileCheck, title: "License Validation", desc: "Medical, nursing, AYUSH and specialty council registrations are validated for currency and authenticity." },
  { icon: Search, title: "Profile Review", desc: "Every profile is reviewed for completeness, accuracy and appropriate scope of practice before going live." },
  { icon: Star, title: "Ratings & Reviews", desc: "Two-way ratings after every shift — hospitals rate professionals, professionals rate hospitals. Quality compounds." },
  { icon: Shield, title: "Platform Moderation", desc: "User reports are reviewed by the MediBricks team and bad actors are removed from the marketplace." },
  { icon: Lock, title: "Secure & Compliant", desc: "Encrypted data, role-based access controls, and an India-first approach to healthcare data handling." },
];

export default function VerificationProcess() {
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Verification & Trust on MediBricks — Credential and License Checks"
        description="How MediBricks verifies every healthcare professional: credential verification, license validation, profile review, two-way ratings, platform moderation, and secure data handling."
        path="/verification-process"
      />
      <Navigation />

      <section className="bg-gradient-to-br from-primary/5 via-background to-secondary/5 py-20">
        <div className="container mx-auto px-6 max-w-4xl text-center space-y-4">
          <Badge variant="secondary" className="mx-auto w-fit">Verification & Trust</Badge>
          <h1 className="text-3xl md:text-5xl font-semibold font-heading text-primary leading-tight">
            How we keep the marketplace trustworthy.
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
            Hospitals need confidence in candidate quality and professionals need confidence in
            the facilities they work at. MediBricks builds that confidence into the platform.
          </p>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-6 max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-5">
          {STEPS.map((s) => (
            <div key={s.title} className="rounded-2xl bg-card border border-primary/10 p-6 shadow-sm">
              <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                <s.icon className="h-5 w-5 text-primary" />
              </div>
              <div className="font-semibold text-primary mb-1">{s.title}</div>
              <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
