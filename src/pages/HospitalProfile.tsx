import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { format } from "date-fns";
import { track } from "@/lib/product-analytics";
import { supabase } from "@/integrations/supabase/client";
import Navigation from "@/components/Navigation";
import SEO from "@/components/SEO";
import ShareHospitalButton from "@/components/ShareHospitalButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Globe,
  MapPin,
  Phone,
  Shield,
  Star,
  Stethoscope,
} from "lucide-react";

function formatTime(t: string) {
  const [h, m] = t.split(":");
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 || 12;
  return `${h12}:${m} ${ampm}`;
}

function StarRating({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" }) {
  const iconClass = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5 lg:h-4 lg:w-4";
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={cn(
            iconClass,
            i < rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/25"
          )}
        />
      ))}
    </div>
  );
}

function SectionLabel({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-3 lg:mb-4">
      <h2 className="text-sm lg:text-base font-semibold text-foreground tracking-tight">{children}</h2>
      {action}
    </div>
  );
}

function StatsLine({ stats }: { stats: HospitalPublicStats }) {
  const parts: string[] = [];
  if (stats.averageRating !== null) parts.push(`${stats.averageRating.toFixed(1)} ★ rating`);
  if (stats.reviewCount > 0) parts.push(`${stats.reviewCount} review${stats.reviewCount === 1 ? "" : "s"}`);
  if (stats.openJobs > 0) parts.push(`${stats.openJobs} open shift${stats.openJobs === 1 ? "" : "s"}`);
  if (stats.completedShifts > 0) parts.push(`${stats.completedShifts} completed`);

  if (parts.length === 0) return null;

  return (
    <p className="text-sm lg:text-base text-muted-foreground leading-relaxed">
      {parts.join(" · ")}
    </p>
  );
}

function ContactPill({
  href,
  icon,
  label,
  external,
  onClick,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  external?: boolean;
  onClick?: () => void;
}) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 lg:px-4 lg:py-2 text-xs lg:text-sm font-medium text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors"
    >
      {icon}
      {label}
    </a>
  );
}

function OpenShiftRow({ job, onNavigate }: { job: HospitalPublicJob; onNavigate: (path: string) => void }) {
  const shiftDate = new Date(job.shift_date + "T00:00:00");
  const jobPath = job.slug ? `/jobs/${job.slug}` : "/jobs";

  return (
    <button
      type="button"
      onClick={() => onNavigate(jobPath)}
      className="w-full text-left px-4 py-4 lg:px-6 lg:py-5 border-b border-border hover:bg-muted/40 active:bg-muted/60 transition-colors"
    >
      <div className="flex items-start justify-between gap-3 lg:gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] lg:text-base font-semibold text-foreground leading-snug line-clamp-2">
            {job.title}
          </h3>
          <p className="text-sm lg:text-[15px] text-muted-foreground mt-1 truncate">
            {format(shiftDate, "EEE, MMM d")} · {formatTime(job.shift_start_time)} – {formatTime(job.shift_end_time)}
          </p>
          <p className="text-xs lg:text-sm text-muted-foreground/80 mt-1 truncate">
            {job.department} · {job.required_specialization}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          {job.compensation && (
            <span className="text-sm lg:text-base font-bold text-foreground whitespace-nowrap">
              ₹{job.compensation.toLocaleString("en-IN")}/hr
            </span>
          )}
          <ChevronRight className="h-4 w-4 lg:h-5 lg:w-5 text-muted-foreground/30" />
        </div>
      </div>
    </button>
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
          .eq("is_seed_data", false)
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

      const hospitalSlug = hp.slug || hp.id;
      track("hospital_viewed", {
        hospitalSlug,
        hospitalName: hp.hospital_name,
        openJobs: openJobs.length,
      });
      track("hospital_profile_viewed", {
        hospitalSlug,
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
    track("hospital_jobs_viewed", { hospitalSlug: slug || "" });
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-9 w-9 border-2 border-primary/20 border-t-primary" />
        </div>
      </div>
    );
  }

  if (notFound || !hospital || !stats) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-md mx-auto px-4 py-24 text-center">
          <Building2 className="h-11 w-11 text-muted-foreground/35 mx-auto mb-4" />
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
  const trackMapsOpened = () => {
    track("maps_opened", { hospitalSlug: pageSlug });
  };
  const seo = buildHospitalSEO(hospital, stats, reviews);
  const locationParts = [hospital.city, hospital.state].filter(Boolean).join(", ");
  const faqItems = getHospitalFaqItems(hospital.hospital_name);
  const mapsUrl =
    hospital.latitude && hospital.longitude
      ? `https://maps.google.com/?q=${hospital.latitude},${hospital.longitude}`
      : hospital.address
        ? `https://maps.google.com/?q=${encodeURIComponent(hospital.address)}`
        : null;

  const hasCredentials =
    hospital.is_verified ||
    hospital.nabh_accredited ||
    hospital.certifications.length > 0 ||
    hospital.years_in_operation ||
    hospital.awards.length > 0;

  const hasAbout =
    hospital.description ||
    hospital.mission ||
    hospital.specialties.length > 0 ||
    hospital.departments.length > 0;

  const hasContactLinks = hospital.website || mapsUrl || hospital.phone;

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-10">
      <SEO
        title={seo.title}
        description={seo.description}
        path={seo.path}
        ogImage={seo.ogImage}
        jsonLd={seo.jsonLd}
      />
      <Navigation />

      {/* ── Profile header ── */}
      <header className="border-b border-border bg-card">
        <div className="max-w-2xl lg:max-w-4xl mx-auto px-4 lg:px-8 pt-3 lg:pt-5 pb-5 lg:pb-7">
          <div className="flex items-center justify-between mb-4 lg:mb-5">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-1 text-sm lg:text-base text-muted-foreground hover:text-foreground transition-colors -ml-1 py-1"
            >
              <ArrowLeft className="h-4 w-4 lg:h-5 lg:w-5" />
              Back
            </button>
            <div className="hidden sm:block">
              <ShareHospitalButton
                hospitalName={hospital.hospital_name}
                slug={pageSlug}
                city={hospital.city}
                buttonSize="sm"
                variant="ghost"
              />
            </div>
          </div>

          <div className="flex items-start gap-3.5 lg:gap-5">
            {hospital.logo_url ? (
              <img
                src={hospital.logo_url}
                alt=""
                className="w-12 h-12 lg:w-16 lg:h-16 rounded-xl object-cover border border-border flex-shrink-0"
              />
            ) : (
              <div className="w-12 h-12 lg:w-16 lg:h-16 rounded-xl bg-primary/8 flex items-center justify-center flex-shrink-0">
                <Building2 className="h-6 w-6 lg:h-8 lg:w-8 text-primary/70" />
              </div>
            )}

            <div className="flex-1 min-w-0">
              <h1 className="text-lg lg:text-2xl font-bold text-foreground leading-tight tracking-tight">
                {hospital.hospital_name}
              </h1>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-sm lg:text-base text-muted-foreground">
                {hospital.is_verified && (
                  <span className="inline-flex items-center gap-1 text-secondary font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
                    Verified
                  </span>
                )}
                {hospital.is_verified && <span className="text-border">·</span>}
                <span>{formatHospitalType(hospital.hospital_type)}</span>
                {locationParts && (
                  <>
                    <span className="text-border">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 lg:h-3.5 lg:w-3.5" />
                      {locationParts}
                    </span>
                  </>
                )}
              </div>

              <div className="mt-2">
                <StatsLine stats={stats} />
              </div>
            </div>
          </div>

          {hasContactLinks && (
            <div className="flex flex-wrap gap-2 lg:gap-2.5 mt-4 lg:mt-5">
              {hospital.website && (
                <ContactPill
                  href={hospital.website}
                  icon={<Globe className="h-3 w-3" />}
                  label="Website"
                  external
                />
              )}
              {mapsUrl && (
                <ContactPill
                  href={mapsUrl}
                  icon={<MapPin className="h-3 w-3" />}
                  label="Directions"
                  external
                  onClick={trackMapsOpened}
                />
              )}
              {hospital.phone && (
                <ContactPill
                  href={`tel:${hospital.phone}`}
                  icon={<Phone className="h-3 w-3" />}
                  label="Call"
                />
              )}
            </div>
          )}

          {/* Desktop primary CTA */}
          {stats.openJobs > 0 && (
            <div className="hidden sm:flex mt-4 lg:mt-5">
              <Button onClick={scrollToShifts} size="sm" className="gap-1.5 lg:h-11 lg:px-5 lg:text-base">
                View {stats.openJobs} open shift{stats.openJobs === 1 ? "" : "s"}
              </Button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-2xl lg:max-w-4xl mx-auto">
        {/* ── Open shifts ── */}
        <section id="open-shifts" className="border-b border-border">
          <div className="px-4 lg:px-8 pt-5 lg:pt-7 pb-2">
            <SectionLabel
              action={
                stats.openJobs > 0 ? (
                  <span className="text-xs lg:text-sm font-medium text-muted-foreground tabular-nums">
                    {stats.openJobs}
                  </span>
                ) : undefined
              }
            >
              Open shifts
            </SectionLabel>
          </div>

          {jobs.length === 0 ? (
            <div className="px-4 lg:px-8 pb-8 text-center">
              <Stethoscope className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3 mt-2" />
              <p className="text-sm font-medium text-foreground">No shifts right now</p>
              <p className="text-xs text-muted-foreground mt-1 mb-4">
                Check back soon or browse all openings.
              </p>
              <Button variant="outline" size="sm" onClick={() => navigate("/jobs")}>
                Browse all shifts
              </Button>
            </div>
          ) : (
            <div className="border-t border-border">
              {jobs.map((job) => (
                <OpenShiftRow key={job.id} job={job} onNavigate={navigate} />
              ))}
            </div>
          )}
        </section>

        {/* ── Trust & credentials ── */}
        {hasCredentials && (
          <section className="px-4 lg:px-8 py-5 lg:py-7 border-b border-border">
            <SectionLabel>Credentials</SectionLabel>
            <div className="flex flex-wrap gap-1.5 lg:gap-2">
              {hospital.is_verified && (
                <Badge variant="secondary" className="gap-1 font-normal text-xs lg:text-sm">
                  <Shield className="h-3 w-3" />
                  MediBricks Verified
                </Badge>
              )}
              {hospital.nabh_accredited && (
                <Badge variant="outline" className="gap-1 font-normal text-xs lg:text-sm">
                  <Award className="h-3 w-3" />
                  NABH
                </Badge>
              )}
              {hospital.certifications.map((cert) => (
                <Badge key={cert} variant="outline" className="font-normal text-xs lg:text-sm">
                  {cert}
                </Badge>
              ))}
              {hospital.years_in_operation && (
                <Badge variant="outline" className="font-normal text-xs lg:text-sm">
                  {hospital.years_in_operation}+ years
                </Badge>
              )}
            </div>
            {hospital.awards.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {hospital.awards.map((award) => (
                  <li key={award} className="text-sm lg:text-base text-muted-foreground flex items-start gap-2">
                    <Award className="h-3.5 w-3.5 lg:h-4 lg:w-4 text-primary/60 mt-0.5 flex-shrink-0" />
                    {award}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* ── Reviews ── */}
        {reviews.length > 0 && (
          <section className="px-4 lg:px-8 py-5 lg:py-7 border-b border-border">
            <SectionLabel
              action={
                stats.averageRating !== null ? (
                  <span className="inline-flex items-center gap-1 text-xs lg:text-sm font-medium text-foreground">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {stats.averageRating.toFixed(1)}
                  </span>
                ) : undefined
              }
            >
              Professional reviews
            </SectionLabel>
            <div className="space-y-4 lg:space-y-5">
              {reviews.slice(0, 5).map((review) => (
                <blockquote
                  key={review.id}
                  className="border-l-2 border-primary/20 pl-3.5 lg:pl-4"
                >
                  <StarRating rating={review.rating} />
                  <p className="text-sm lg:text-base text-foreground mt-1.5 leading-relaxed">
                    {review.review_text}
                  </p>
                  <footer className="text-xs lg:text-sm text-muted-foreground mt-1.5">
                    {review.role_title}
                    {review.specialty && ` · ${review.specialty}`}
                    {review.shift_completed_date &&
                      ` · ${format(new Date(review.shift_completed_date + "T00:00:00"), "MMM yyyy")}`}
                  </footer>
                </blockquote>
              ))}
            </div>
          </section>
        )}

        {/* ── About ── */}
        {hasAbout && (
          <section className="px-4 lg:px-8 py-5 lg:py-7 border-b border-border">
            <SectionLabel>About</SectionLabel>
            {hospital.description && (
              <p className="text-sm lg:text-base text-muted-foreground leading-relaxed">
                {hospital.description}
              </p>
            )}
            {hospital.mission && (
              <p className="text-sm lg:text-base text-foreground/80 leading-relaxed mt-3 italic">
                {hospital.mission}
              </p>
            )}
            {(hospital.specialties.length > 0 || hospital.departments.length > 0) && (
              <div className="flex flex-wrap gap-1.5 mt-4">
                {[...hospital.specialties, ...hospital.departments].map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex rounded-md bg-muted/60 px-2 py-0.5 lg:px-2.5 lg:py-1 text-xs lg:text-sm text-muted-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ── Location ── */}
        {(hospital.address || mapsUrl) && (
          <section className="px-4 lg:px-8 py-5 lg:py-7 border-b border-border">
            <SectionLabel>Location</SectionLabel>
            {hospital.address && (
              <p className="text-sm lg:text-base text-muted-foreground leading-relaxed mb-3">
                {hospital.address}
                {locationParts && `, ${locationParts}`}
              </p>
            )}
            {hospital.latitude && hospital.longitude && (
              <div className="rounded-lg overflow-hidden border border-border aspect-[2/1] bg-muted mb-3">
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
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={trackMapsOpened}
                className="inline-flex items-center gap-1.5 text-sm lg:text-base font-medium text-primary hover:text-primary/80 transition-colors"
              >
                Open in Google Maps
                <ExternalLink className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
              </a>
            )}
          </section>
        )}

        {/* ── FAQ ── */}
        <section className="px-4 lg:px-8 py-5 lg:py-7">
          <SectionLabel>FAQ</SectionLabel>
          <Accordion type="single" collapsible className="w-full -mx-1">
            {faqItems.map((item, i) => (
              <AccordionItem key={i} value={`faq-${i}`} className="border-border/60">
                <AccordionTrigger className="text-sm lg:text-base text-left py-3 lg:py-4 hover:no-underline">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="text-sm lg:text-base text-muted-foreground leading-relaxed pb-3 lg:pb-4">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </main>

      {/* Mobile sticky CTA */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-50 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90 px-4 py-2.5 safe-area-pb">
        <div className="flex gap-2 max-w-2xl mx-auto">
          <Button onClick={scrollToShifts} className="flex-1 h-11 font-semibold rounded-xl">
            {stats.openJobs > 0
              ? `View ${stats.openJobs} shift${stats.openJobs === 1 ? "" : "s"}`
              : "View shifts"}
          </Button>
          <ShareHospitalButton
            hospitalName={hospital.hospital_name}
            slug={pageSlug}
            city={hospital.city}
            buttonSize="default"
            variant="outline"
          />
        </div>
      </div>
    </div>
  );
}
