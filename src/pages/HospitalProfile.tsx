import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { format } from "date-fns";
import { track } from "@vercel/analytics";
import { supabase } from "@/integrations/supabase/client";
import Navigation from "@/components/Navigation";
import SEO from "@/components/SEO";
import ShareHospitalButton from "@/components/ShareHospitalButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { buildHospitalSEO, getHospitalFaqItems } from "@/lib/hospital-seo";
import {
  HOSPITAL_JOB_SELECT,
  HospitalPublicJob,
  HospitalPublicStats,
  HospitalReview,
  PUBLIC_HOSPITAL_SELECT,
  PublicHospitalProfile,
  formatHospitalType,
  isUuid,
} from "@/lib/hospital-types";
import {
  ArrowLeft,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  Phone,
  Shield,
  Star,
  Stethoscope,
  Users,
} from "lucide-react";

function formatTime(t: string) {
  const [h, m] = t.split(":");
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 || 12;
  return `${h12}:${m} ${ampm}`;
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={cn(
            "h-3.5 w-3.5",
            i < rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"
          )}
        />
      ))}
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-muted-foreground mb-0.5">
        {icon}
        <span className="text-[10px] font-semibold uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-base font-bold text-foreground leading-tight">{value}</p>
    </div>
  );
}

function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-bold text-foreground">{title}</h2>
      {subtitle && <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
    </div>
  );
}

async function computeStats(
  hospitalId: string,
  reviews: HospitalReview[],
  openJobCount: number
): Promise<HospitalPublicStats> {
  const defaults: HospitalPublicStats = {
    openJobs: openJobCount,
    completedShifts: 0,
    reviewCount: reviews.length,
    averageRating:
      reviews.length > 0
        ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
        : null,
    activeProfessionals: 0,
    professionalsWorkedWith: 0,
    repeatProfessionalRate: null,
    averageFillTimeHours: null,
  };

  try {
    const [closedRes, appsRes] = await Promise.all([
      supabase
        .from("job_posts")
        .select("id", { count: "exact", head: true })
        .eq("hospital_id", hospitalId)
        .eq("status", "closed"),
      supabase
        .from("applications")
        .select("professional_id, status, job_posts!inner(hospital_id)")
        .eq("job_posts.hospital_id", hospitalId),
    ]);

    const apps = (appsRes.error ? [] : appsRes.data || []) as Array<{
      professional_id: string;
      status: string;
    }>;
    const uniqueProfessionals = new Set(apps.map((a) => a.professional_id));
    const acceptedApps = apps.filter((a) => a.status === "accepted");
    const acceptedProfessionals = new Set(acceptedApps.map((a) => a.professional_id));

    const professionalAppCounts = new Map<string, number>();
    for (const app of acceptedApps) {
      professionalAppCounts.set(
        app.professional_id,
        (professionalAppCounts.get(app.professional_id) || 0) + 1
      );
    }
    const repeatCount = [...professionalAppCounts.values()].filter((c) => c > 1).length;

    return {
      ...defaults,
      completedShifts: closedRes.count ?? 0,
      activeProfessionals: acceptedProfessionals.size,
      professionalsWorkedWith: uniqueProfessionals.size,
      repeatProfessionalRate:
        acceptedProfessionals.size > 0
          ? Math.round((repeatCount / acceptedProfessionals.size) * 100)
          : null,
    };
  } catch {
    return defaults;
  }
}

export default function HospitalProfile() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [hospital, setHospital] = useState<PublicHospitalProfile | null>(null);
  const [jobs, setJobs] = useState<HospitalPublicJob[]>([]);
  const [reviews, setReviews] = useState<HospitalReview[]>([]);
  const [stats, setStats] = useState<HospitalPublicStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    loadHospital(slug);
  }, [slug]);

  async function loadHospital(hospitalSlug: string) {
    setLoading(true);
    setNotFound(false);
    try {
      let query = supabase.from("hospital_profiles").select(PUBLIC_HOSPITAL_SELECT);
      if (isUuid(hospitalSlug)) {
        query = query.or(`slug.eq.${hospitalSlug},id.eq.${hospitalSlug}`);
      } else {
        query = query.eq("slug", hospitalSlug);
      }

      const { data: profile, error } = await query.maybeSingle();

      if (error) {
        console.error("Hospital profile query error:", error);
        setNotFound(true);
        return;
      }
      if (!profile) {
        setNotFound(true);
        return;
      }

      const hp = profile as unknown as PublicHospitalProfile;
      setHospital(hp);

      const [jobsRes, reviewsRes] = await Promise.all([
        supabase
          .from("job_posts")
          .select(HOSPITAL_JOB_SELECT)
          .eq("hospital_id", hp.id)
          .eq("status", "open")
          .order("shift_date", { ascending: true }),
        supabase
          .from("hospital_reviews")
          .select("id, rating, review_text, role_title, specialty, shift_completed_date, created_at")
          .eq("hospital_id", hp.id)
          .order("created_at", { ascending: false })
          .limit(20),
      ]);

      const openJobs = (jobsRes.data || []) as unknown as HospitalPublicJob[];
      const hospitalReviews = (reviewsRes.error ? [] : reviewsRes.data || []) as unknown as HospitalReview[];
      setJobs(openJobs);
      setReviews(hospitalReviews);
      setStats(await computeStats(hp.id, hospitalReviews, openJobs.length));

      track("hospital_viewed", {
        hospitalSlug: hp.slug || hp.id,
        hospitalName: hp.hospital_name,
        openJobs: openJobs.length,
      });
    } catch (err) {
      console.error("Error loading hospital:", err);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }

  function scrollToShifts() {
    document.getElementById("open-shifts")?.scrollIntoView({ behavior: "smooth" });
    track("hospital_view_shifts_clicked", { hospitalSlug: slug || "" });
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
        </div>
      </div>
    );
  }

  if (notFound || !hospital || !stats) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-md mx-auto px-4 py-24 text-center">
          <Building2 className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
          <h1 className="text-lg font-semibold text-foreground mb-2">Hospital not found</h1>
          <p className="text-sm text-muted-foreground mb-6">
            This profile may have been removed or the link is incorrect.
          </p>
          <Button onClick={() => navigate("/jobs")}>Browse shifts</Button>
        </div>
      </div>
    );
  }

  const pageSlug = hospital.slug || hospital.id;
  const seo = buildHospitalSEO(hospital, stats, reviews);
  const locationParts = [hospital.city, hospital.state].filter(Boolean).join(", ");
  const faqItems = getHospitalFaqItems(hospital.hospital_name);
  const mapsUrl =
    hospital.latitude && hospital.longitude
      ? `https://maps.google.com/?q=${hospital.latitude},${hospital.longitude}`
      : hospital.address
        ? `https://maps.google.com/?q=${encodeURIComponent(hospital.address)}`
        : null;

  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-8">
      <SEO
        title={seo.title}
        description={seo.description}
        path={seo.path}
        ogImage={seo.ogImage}
        jsonLd={seo.jsonLd}
      />
      <Navigation />

      {/* ── SECTION 1: HERO ── */}
      <header className="border-b border-border bg-gradient-to-b from-primary/5 to-background">
        <div className="max-w-3xl mx-auto px-4 py-5">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <div className="flex items-start gap-4">
            {hospital.logo_url ? (
              <img
                src={hospital.logo_url}
                alt={hospital.hospital_name}
                className="w-14 h-14 rounded-2xl object-cover border border-border flex-shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Building2 className="h-7 w-7 text-primary" />
              </div>
            )}

            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-bold text-foreground leading-tight">
                {hospital.hospital_name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                {hospital.is_verified && (
                  <Badge className="gap-1 bg-secondary/15 text-secondary border-secondary/30 hover:bg-secondary/15">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified Hospital
                  </Badge>
                )}
                <Badge variant="outline" className="text-xs">
                  {formatHospitalType(hospital.hospital_type)}
                </Badge>
              </div>
              {locationParts && (
                <p className="flex items-center gap-1 text-sm text-muted-foreground mt-1.5">
                  <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                  {locationParts}
                </p>
              )}
            </div>
          </div>

          {/* Trust metrics — visible without scrolling */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-4">
            {stats.averageRating !== null && (
              <MetricCard
                label="Rating"
                value={`${stats.averageRating.toFixed(1)} ★`}
                icon={<Star className="h-3 w-3" />}
              />
            )}
            {stats.reviewCount > 0 && (
              <MetricCard
                label="Reviews"
                value={stats.reviewCount}
                icon={<Users className="h-3 w-3" />}
              />
            )}
            <MetricCard
              label="Completed"
              value={stats.completedShifts}
              icon={<CheckCircle2 className="h-3 w-3" />}
            />
            <MetricCard
              label="Active Pros"
              value={stats.activeProfessionals}
              icon={<Stethoscope className="h-3 w-3" />}
            />
            <MetricCard
              label="Open Shifts"
              value={stats.openJobs}
              icon={<Clock className="h-3 w-3" />}
            />
          </div>

          {/* CTAs */}
          <div className="flex flex-wrap gap-2 mt-4">
            <Button onClick={scrollToShifts} className="gap-1.5 flex-1 sm:flex-none">
              View Open Shifts
              {stats.openJobs > 0 && (
                <Badge variant="secondary" className="ml-1 bg-primary-foreground/20 text-primary-foreground">
                  {stats.openJobs}
                </Badge>
              )}
            </Button>
            <ShareHospitalButton
              hospitalName={hospital.hospital_name}
              slug={pageSlug}
              city={hospital.city}
              buttonSize="default"
            />
          </div>

          {/* Quick links */}
          <div className="flex flex-wrap gap-3 mt-3">
            {hospital.website && (
              <a
                href={hospital.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
              >
                <Globe className="h-3 w-3" />
                Website
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            )}
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
              >
                <MapPin className="h-3 w-3" />
                Google Maps
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            )}
            {hospital.phone && (
              <a
                href={`tel:${hospital.phone}`}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
              >
                <Phone className="h-3 w-3" />
                Call
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-8">
        {/* ── SECTION 4: OPEN SHIFTS (priority on mobile) ── */}
        <section id="open-shifts">
          <SectionHeading
            title="Open Shifts"
            subtitle={
              stats.openJobs > 0
                ? `${stats.openJobs} active opening${stats.openJobs === 1 ? "" : "s"} at this facility`
                : "No open shifts right now — check back soon"
            }
          />

          {jobs.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <Stethoscope className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="font-medium text-foreground">No shifts currently available</p>
                <p className="text-sm text-muted-foreground mt-1">
                  This hospital posts regularly. Browse all shifts on MediBricks.
                </p>
                <Button variant="outline" className="mt-4" onClick={() => navigate("/jobs")}>
                  Browse all shifts
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {jobs.map((job) => {
                const shiftDate = new Date(job.shift_date + "T00:00:00");
                const jobPath = job.slug ? `/jobs/${job.slug}` : "/jobs";
                return (
                  <Card key={job.id} className="hover:shadow-sm transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-foreground text-[15px] leading-snug">
                            {job.title}
                          </h3>
                          <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground mt-1.5">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {format(shiftDate, "EEE, MMM d")}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" />
                              {formatTime(job.shift_start_time)} – {formatTime(job.shift_end_time)}
                            </span>
                            {job.compensation && (
                              <span className="font-semibold text-foreground">
                                ₹{job.compensation.toLocaleString("en-IN")}/hr
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            <Badge variant="outline" className="text-xs">{job.department}</Badge>
                            <Badge variant="outline" className="text-xs">{job.required_specialization}</Badge>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground/40 flex-shrink-0 mt-1 lg:hidden" />
                      </div>
                      <div className="flex gap-2 mt-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => navigate(jobPath)}
                        >
                          View Details
                        </Button>
                        <Button size="sm" className="flex-1" onClick={() => navigate(jobPath)}>
                          Apply
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* ── SECTION 3: TRUST & CREDENTIALS ── */}
        <section>
          <SectionHeading title="Trust & Credentials" subtitle="Verified information for your peace of mind" />
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex flex-wrap gap-2">
                {hospital.is_verified && (
                  <Badge className="gap-1.5 bg-secondary/10 text-secondary border-secondary/30">
                    <Shield className="h-3.5 w-3.5" />
                    MediBricks Verified
                  </Badge>
                )}
                {hospital.nabh_accredited && (
                  <Badge variant="outline" className="gap-1.5">
                    <Award className="h-3.5 w-3.5" />
                    NABH Accredited
                  </Badge>
                )}
                {hospital.certifications.map((cert) => (
                  <Badge key={cert} variant="outline" className="text-xs">
                    {cert}
                  </Badge>
                ))}
              </div>
              {hospital.years_in_operation && (
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{hospital.years_in_operation}+ years</span> in operation
                </p>
              )}
              {hospital.awards.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Awards</p>
                  <ul className="space-y-1">
                    {hospital.awards.map((award) => (
                      <li key={award} className="text-sm text-foreground flex items-start gap-2">
                        <Award className="h-3.5 w-3.5 text-primary mt-0.5 flex-shrink-0" />
                        {award}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {!hospital.is_verified && !hospital.nabh_accredited && hospital.certifications.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Credential details will appear here once verified by MediBricks.
                </p>
              )}
            </CardContent>
          </Card>
        </section>

        {/* ── SECTION 5: REVIEWS ── */}
        {reviews.length > 0 && (
          <section>
            <SectionHeading
              title="Reviews from Professionals"
              subtitle={`${stats.reviewCount} review${stats.reviewCount === 1 ? "" : "s"} · ${stats.averageRating?.toFixed(1)} average`}
            />
            <div className="space-y-3">
              {reviews.map((review) => (
                <Card key={review.id}>
                  <CardContent className="p-4">
                    <StarRating rating={review.rating} />
                    <p className="text-sm text-foreground mt-2 leading-relaxed">{review.review_text}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      — {review.role_title}
                      {review.specialty ? ` · ${review.specialty}` : ""}
                      {review.shift_completed_date &&
                        ` · ${format(new Date(review.shift_completed_date + "T00:00:00"), "MMM yyyy")}`}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* ── SECTION 2: ABOUT ── */}
        {(hospital.description || hospital.mission || hospital.specialties.length > 0 || hospital.departments.length > 0) && (
          <section>
            <SectionHeading title="About" />
            <Card>
              <CardContent className="p-4 space-y-4">
                {hospital.description && (
                  <p className="text-sm text-muted-foreground leading-relaxed">{hospital.description}</p>
                )}
                {hospital.mission && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Mission</p>
                    <p className="text-sm text-foreground leading-relaxed">{hospital.mission}</p>
                  </div>
                )}
                {hospital.specialties.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Specialities</p>
                    <div className="flex flex-wrap gap-1.5">
                      {hospital.specialties.map((s) => (
                        <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {hospital.departments.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Departments</p>
                    <div className="flex flex-wrap gap-1.5">
                      {hospital.departments.map((d) => (
                        <Badge key={d} variant="outline" className="text-xs">{d}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </section>
        )}

        {/* ── SECTION 6: STATS ── */}
        <section>
          <SectionHeading title="Marketplace Stats" subtitle="Transparency you can trust" />
          <div className="grid grid-cols-2 gap-2">
            <MetricCard label="Shifts Completed" value={stats.completedShifts} icon={<CheckCircle2 className="h-3 w-3" />} />
            <MetricCard label="Professionals" value={stats.professionalsWorkedWith} icon={<Users className="h-3 w-3" />} />
            {stats.repeatProfessionalRate !== null && (
              <MetricCard label="Repeat Rate" value={`${stats.repeatProfessionalRate}%`} icon={<Star className="h-3 w-3" />} />
            )}
            <MetricCard label="Open Now" value={stats.openJobs} icon={<Clock className="h-3 w-3" />} />
          </div>
        </section>

        {/* ── SECTION 7: LOCATION ── */}
        {(hospital.address || mapsUrl) && (
          <section>
            <SectionHeading title="Location" />
            <Card>
              <CardContent className="p-4 space-y-3">
                {hospital.address && (
                  <p className="text-sm text-foreground flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    {hospital.address}
                    {locationParts && `, ${locationParts}`}
                  </p>
                )}
                {hospital.latitude && hospital.longitude && (
                  <div className="rounded-xl overflow-hidden border border-border aspect-[16/9] bg-muted">
                    <iframe
                      title={`Map of ${hospital.hospital_name}`}
                      src={`https://maps.google.com/maps?q=${hospital.latitude},${hospital.longitude}&z=14&output=embed`}
                      className="w-full h-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  </div>
                )}
                {mapsUrl && (
                  <Button variant="outline" size="sm" className="w-full gap-1.5" asChild>
                    <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
                      <MapPin className="h-3.5 w-3.5" />
                      Get Directions
                    </a>
                  </Button>
                )}
              </CardContent>
            </Card>
          </section>
        )}

        {/* ── SECTION 8: FAQ ── */}
        <section>
          <SectionHeading title="Frequently Asked Questions" />
          <Accordion type="single" collapsible className="w-full">
            {faqItems.map((item, i) => (
              <AccordionItem key={i} value={`faq-${i}`}>
                <AccordionTrigger className="text-sm text-left">{item.question}</AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </main>

      {/* Mobile sticky CTA */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-50 border-t border-border bg-background/95 backdrop-blur px-4 py-3">
        <div className="flex gap-2 max-w-3xl mx-auto">
          <Button onClick={scrollToShifts} className="flex-1 h-11 font-semibold">
            View Open Shifts
            {stats.openJobs > 0 && ` (${stats.openJobs})`}
          </Button>
          <ShareHospitalButton
            hospitalName={hospital.hospital_name}
            slug={pageSlug}
            city={hospital.city}
            buttonSize="default"
          />
        </div>
      </div>
    </div>
  );
}
