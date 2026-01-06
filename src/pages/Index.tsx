import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Building2, 
  UserCircle, 
  Briefcase, 
  Clock, 
  Shield, 
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  Users,
  Sparkles,
  Zap,
  Mail,
  Loader2
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import MediBricksLogo from "@/components/MediBricksLogo";
import { supabase } from "@/integrations/supabase/client";

export default function Index() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const getDeviceType = () => {
    const ua = navigator.userAgent;
    if (/tablet|ipad|playbook|silk/i.test(ua)) return "tablet";
    if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) return "mobile";
    return "desktop";
  };

  const getUTMParams = () => {
    const params = new URLSearchParams(window.location.search);
    return {
      utm_source: params.get("utm_source") || undefined,
      utm_medium: params.get("utm_medium") || undefined,
      utm_campaign: params.get("utm_campaign") || undefined,
    };
  };

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    
    setIsSubmitting(true);

    // Collect analytics data
    const utmParams = getUTMParams();
    const analyticsData = {
      email: email.trim().toLowerCase(),
      user_agent: navigator.userAgent,
      referrer: document.referrer || undefined,
      screen_width: window.screen.width,
      screen_height: window.screen.height,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      language: navigator.language,
      device_type: getDeviceType(),
      ...utmParams,
      latitude: undefined as number | undefined,
      longitude: undefined as number | undefined,
      city: undefined as string | undefined,
      country: undefined as string | undefined,
    };

    // Try to get location (will prompt user)
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          timeout: 5000,
          maximumAge: 300000,
        });
      });
      analyticsData.latitude = position.coords.latitude;
      analyticsData.longitude = position.coords.longitude;
    } catch {
      // User denied or location unavailable - continue without it
    }

    // Call edge function to capture IP and store data
    const { data, error } = await supabase.functions.invoke("join-waitlist", {
      body: analyticsData,
    });
    
    setIsSubmitting(false);
    
    if (error || data?.error) {
      if (data?.error === "duplicate") {
        toast({
          title: "Already on the list!",
          description: "This email is already registered for our waitlist.",
        });
        setIsSubmitted(true);
      } else {
        toast({
          title: "Oops!",
          description: "Something went wrong. Please try again.",
          variant: "destructive",
        });
      }
      return;
    }
    
    setIsSubmitted(true);
    setEmail("");
    
    toast({
      title: "You're on the list! 🎉",
      description: "We'll notify you when MediBricks launches.",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur-xl shadow-md border-primary/10">
        <div className="container mx-auto px-6 py-5 flex items-center justify-between">
          <div 
            className="flex items-center gap-3 cursor-pointer" 
            onClick={() => navigate("/")}
          >
            <MediBricksLogo variant="default" size="md" />
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => navigate("/jobs")} size="lg">
              Browse Jobs
            </Button>
            <Button onClick={() => navigate("/auth")} size="lg" className="bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-md hover:shadow-lg">
              Get Started
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-secondary/5 to-primary/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,hsl(217_91%_60%/.1),transparent_50%)] pointer-events-none"></div>
        <div className="container mx-auto px-6 py-24 md:py-32 lg:py-40 relative z-10">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <Badge className="w-fit mx-auto shadow-md bg-gradient-to-r from-secondary to-secondary/80 text-white border-0" variant="secondary">
              <Sparkles className="h-3 w-3 mr-1.5" strokeWidth={2} />
              The Future of Workforce Management
            </Badge>
            
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-heading leading-[1.1] tracking-tight">
              <span className="bg-gradient-to-r from-primary via-primary to-secondary bg-clip-text text-transparent">Instantly Connect with Vetted Medical </span>
              <span className="bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent">Professionals for Any Shift</span>
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed max-w-2xl mx-auto">
              Staff Smarter. Not Harder. Our platform provides immediate, pre-vetted, on-demand medical staff to fill critical short-term needs, ensuring zero downtime and optimized payroll.
            </p>
            
            {/* Waitlist Signup */}
            <div className="max-w-md mx-auto pt-4">
              {isSubmitted ? (
                <div className="flex items-center justify-center gap-3 p-4 rounded-xl bg-primary/10 border border-primary/20">
                  <CheckCircle2 className="h-6 w-6 text-primary" />
                  <span className="text-primary font-medium">You're on the waitlist! We'll be in touch soon.</span>
                </div>
              ) : (
                <form onSubmit={handleWaitlistSubmit} className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="pl-10 h-12 text-base"
                    />
                  </div>
                  <Button 
                    type="submit"
                    size="lg"
                    disabled={isSubmitting}
                    className="h-12 px-6 shadow-lg hover:shadow-xl bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <>
                        Join Waitlist
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </>
                    )}
                  </Button>
                </form>
              )}
              <p className="text-sm text-muted-foreground mt-3 text-center">
                Be the first to know when we launch. No spam, ever.
              </p>
            </div>

            {/* Trust Indicators */}
            <div className="flex flex-wrap gap-6 md:gap-8 justify-center pt-8">
              <div className="flex items-center gap-2.5 text-sm md:text-base text-foreground">
                <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0" strokeWidth={2} />
                <span>Credential Verification</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm md:text-base text-foreground">
                <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0" strokeWidth={2} />
                <span>24/7 Support</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm md:text-base text-foreground">
                <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0" strokeWidth={2} />
                <span>Seamless Onboarding</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-32">
        <div className="container mx-auto px-6">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-20 space-y-4">
              <Badge variant="secondary" className="mx-auto w-fit">
                Simple Process
              </Badge>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold font-heading text-primary">How It Works</h2>
              <p className="text-lg text-muted-foreground max-w-xl mx-auto">
                Three simple steps to connect hospitals with pre-vetted healthcare professionals.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8">
              <div className="text-center space-y-4">
                <div className="mx-auto h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                  <Briefcase className="h-8 w-8 text-primary" strokeWidth={1.5} />
                </div>
                <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold text-sm mb-2">
                  1
                </div>
                <h3 className="text-xl font-bold font-heading text-primary">Post Open Shifts</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Healthcare facilities post open shifts with date, role, and department details in minutes.
                </p>
              </div>

              <div className="text-center space-y-4">
                <div className="mx-auto h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                  <Users className="h-8 w-8 text-primary" strokeWidth={1.5} />
                </div>
                <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold text-sm mb-2">
                  2
                </div>
                <h3 className="text-xl font-bold font-heading text-primary">Professionals Apply</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Pre-vetted healthcare professionals browse available shifts and apply instantly.
                </p>
              </div>

              <div className="text-center space-y-4">
                <div className="mx-auto h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                  <CheckCircle2 className="h-8 w-8 text-primary" strokeWidth={1.5} />
                </div>
                <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold text-sm mb-2">
                  3
                </div>
                <h3 className="text-xl font-bold font-heading text-primary">Review, Confirm & Pay</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Facilities review applications, confirm the shift, and <strong>handle payment directly.</strong>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* For Hospitals Section */}
      <section className="py-32 bg-gradient-to-br from-primary/5 via-background to-secondary/5">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16 space-y-4">
              <Badge variant="secondary" className="mx-auto w-fit">
                For Hospitals & Clinics
              </Badge>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold font-heading text-primary">The Future of Workforce Management</h2>
              <p className="text-lg text-muted-foreground max-w-xl mx-auto">
                Immediate, pre-vetted, on-demand medical staff to fill critical short-term needs, ensuring zero downtime and optimized payroll.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
              {[
                { icon: Briefcase, title: "Fill Your Shifts in Under 60 Minutes", desc: "Post job listings for short-term or locum positions and get immediate responses from qualified professionals." },
                { icon: Users, title: "Access Pre-Vetted Professionals", desc: "Review detailed profiles of verified healthcare professionals with credential verification." },
                { icon: Clock, title: "On-Demand Medical Workforce", desc: "Match with the right candidates instantly to ensure zero downtime." },
                { icon: Shield, title: "Secure & Compliant", desc: "Build trusted relationships with professionals backed by secure, verified processes." },
              ].map((item, index) => (
                <div key={index} className="flex items-start gap-4 p-6 rounded-xl bg-card border border-border/50">
                  <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <item.icon className="h-6 w-6 text-primary" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold font-heading text-primary mb-2">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center">
              <Button 
                size="lg" 
                onClick={() => navigate("/auth")}
                className="shadow-md group"
              >
                <Building2 className="mr-2 h-5 w-5" strokeWidth={2} />
                Staff Smarter. Not Harder.
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" strokeWidth={2} />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* For Professionals Section */}
      <section className="py-32">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16 space-y-4">
              <Badge variant="secondary" className="mx-auto w-fit">
                For Healthcare Professionals
              </Badge>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold font-heading text-primary">The Control You Deserve</h2>
              <p className="text-lg text-muted-foreground max-w-xl mx-auto">
                Find flexible, high-paying shifts that fit your life. Take back control of your schedule and career, without the commitment of a full-time contract.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
              {[
                { icon: Briefcase, title: "Access the Largest Network of Flexible Medical Jobs", desc: "Browse high-paying locum and temporary positions that match your availability and expertise." },
                { icon: Zap, title: "Your Schedule. Your Terms.", desc: "Competitive rates for flexible work with secure, timely payments. Work when you want." },
                { icon: TrendingUp, title: "Build Your Professional Reputation", desc: "Showcase your credentials, experience, and collect verified reviews from healthcare facilities." },
                { icon: Shield, title: "Work with Trusted Facilities", desc: "All facilities are verified and positions are backed by secure, compliant contracts." },
              ].map((item, index) => (
                <div key={index} className="flex items-start gap-4 p-6 rounded-xl bg-card border border-border/50">
                  <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <item.icon className="h-6 w-6 text-primary" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold font-heading text-primary mb-2">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center">
              <Button 
                size="lg" 
                onClick={() => navigate("/auth")}
                className="shadow-md group"
              >
                <UserCircle className="mr-2 h-5 w-5" strokeWidth={2} />
                Find Your Next Shift. Instantly.
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" strokeWidth={2} />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 bg-gradient-to-br from-primary/10 via-secondary/5 to-primary/10">
        <div className="container mx-auto px-6">
          <div className="max-w-3xl mx-auto text-center space-y-8">
            <Badge variant="secondary" className="mx-auto w-fit">
              Coming Soon
            </Badge>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold font-heading text-primary">
              Be Part of the Healthcare Revolution
            </h2>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              We're launching soon! Join our waitlist to get early access and be the first to experience the future of healthcare staffing.
            </p>
            
            {/* Bottom Waitlist Form */}
            <div className="max-w-md mx-auto pt-4">
              {isSubmitted ? (
                <div className="flex items-center justify-center gap-3 p-4 rounded-xl bg-primary/10 border border-primary/20">
                  <CheckCircle2 className="h-6 w-6 text-primary" />
                  <span className="text-primary font-medium">You're on the waitlist!</span>
                </div>
              ) : (
                <form onSubmit={handleWaitlistSubmit} className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="pl-10 h-12 text-base"
                    />
                  </div>
                  <Button 
                    type="submit"
                    size="lg"
                    disabled={isSubmitting}
                    className="h-12 px-6"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <>
                        Join Waitlist
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </>
                    )}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-muted/30">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div className="space-y-4">
              <MediBricksLogo variant="default" size="md" ecgColor="text" />
              <p className="text-sm text-muted-foreground">
                Trust, Efficiency, and Care. Connecting healthcare facilities with pre-vetted medical professionals for immediate staffing needs.
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold font-heading text-primary mb-4">For Professionals</h4>
              <ul className="space-y-2 text-sm text-foreground">
                <li><a href="/jobs" className="hover:text-primary transition-colors">Browse Jobs</a></li>
                <li><a href="/auth" className="hover:text-primary transition-colors">Create Profile</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold font-heading text-primary mb-4">For Facilities</h4>
              <ul className="space-y-2 text-sm text-foreground">
                <li><a href="/auth" className="hover:text-primary transition-colors">Fill Your Shifts in Under 60 Minutes</a></li>
                <li><a href="/auth" className="hover:text-primary transition-colors">Access Pre-Vetted Professionals</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold font-heading text-primary mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Contact</a></li>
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
