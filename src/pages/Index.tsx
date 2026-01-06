import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  MapPin,
  Clock,
  Wallet,
  Calendar,
  ArrowRight,
  CheckCircle2,
  Star,
  Heart,
  Mail,
  Loader2,
  Sparkles
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import MediBricksLogo from "@/components/MediBricksLogo";
import { supabase } from "@/integrations/supabase/client";

export default function Index() {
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
    };

    const { data, error } = await supabase.functions.invoke("join-waitlist", {
      body: analyticsData,
    });
    
    setIsSubmitting(false);
    
    if (error || data?.error) {
      if (data?.error === "duplicate") {
        toast({
          title: "You're already in! 🎉",
          description: "We'll notify you as soon as we launch.",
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
      title: "Welcome aboard! 🎉",
      description: "You'll be the first to know when we launch.",
    });
  };

  const benefits = [
    {
      icon: Wallet,
      title: "Earn More",
      description: "Get paid what you deserve. Direct payments, no middlemen.",
    },
    {
      icon: Calendar,
      title: "Your Schedule",
      description: "Pick shifts that fit your life. Mornings, nights, weekends.",
    },
    {
      icon: MapPin,
      title: "Work Nearby",
      description: "Find hospitals close to home. Less commute, more balance.",
    },
    {
      icon: Clock,
      title: "Fast Payments",
      description: "No more chasing. Get paid after every completed shift.",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Simple Nav - Logo only on mobile */}
      <nav className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-4 flex items-center justify-center">
          <MediBricksLogo variant="default" size="md" />
        </div>
      </nav>

      {/* Hero - Mobile First */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent pointer-events-none" />
        
        <div className="container mx-auto px-4 py-8 md:py-16 relative z-10">
          <div className="max-w-xl mx-auto text-center space-y-6">
            
            {/* Social Proof Badge */}
            <Badge className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary border-primary/20 font-medium">
              <Sparkles className="h-3.5 w-3.5" />
              Now Accepting Early Signups
            </Badge>
            
            {/* Headline - Emotional, Direct */}
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold font-heading leading-tight tracking-tight text-foreground">
              Work Less. Earn More.{" "}
              <span className="text-primary">On Your Terms.</span>
            </h1>
            
            {/* Subheadline - Clear Value */}
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              MediBricks connects doctors & nurses with{" "}
              <span className="text-foreground font-medium">flexible, high-paying shifts</span> at hospitals near you.{" "}
              <span className="text-foreground font-medium">No agencies. No hassle.</span>
            </p>

            {/* Waitlist Form */}
            <div className="pt-4 space-y-3">
              {isSubmitted ? (
                <div className="flex items-center justify-center gap-3 p-4 rounded-2xl bg-primary/10 border border-primary/20">
                  <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0" />
                  <span className="text-primary font-medium text-sm md:text-base">
                    You're in! We'll notify you when we launch.
                  </span>
                </div>
              ) : (
                <form onSubmit={handleWaitlistSubmit} className="space-y-3">
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="pl-12 h-14 text-base rounded-xl border-2 border-muted focus:border-primary"
                    />
                  </div>
                  <Button 
                    type="submit"
                    size="lg"
                    disabled={isSubmitting}
                    className="w-full h-14 text-base font-semibold rounded-xl shadow-lg shadow-primary/25"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <>
                        Get Early Access
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </>
                    )}
                  </Button>
                </form>
              )}
              <p className="text-xs text-muted-foreground">
                Be first to know when we launch. No spam, ever.
              </p>
            </div>

            {/* Quick Trust */}
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Heart className="h-4 w-4 text-red-500" />
                100% free for healthcare staff
              </span>
              <span className="flex items-center gap-1.5">
                <Star className="h-4 w-4 text-yellow-500" />
                Verified hospitals only
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits - Card Grid */}
      <section className="py-12 md:py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-2xl md:text-3xl font-bold font-heading text-center mb-8 text-foreground">
              Why Doctors & Nurses Love Us
            </h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {benefits.map((benefit, index) => (
                <div 
                  key={index} 
                  className="p-5 rounded-2xl bg-card border border-border/50 hover:border-primary/30 hover:shadow-lg transition-all duration-200"
                >
                  <div className="flex items-start gap-4">
                    <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <benefit.icon className="h-5 w-5 text-primary" strokeWidth={2} />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground mb-1">{benefit.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{benefit.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works - Simple */}
      <section className="py-12 md:py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="max-w-xl mx-auto text-center">
            <h2 className="text-2xl md:text-3xl font-bold font-heading mb-8 text-foreground">
              How It Works
            </h2>
            
            <div className="space-y-6 text-left">
              {[
                { step: "1", title: "Create your profile", desc: "Add your qualifications & availability in 2 minutes" },
                { step: "2", title: "Browse nearby shifts", desc: "See real-time openings at hospitals near you" },
                { step: "3", title: "Apply with one tap", desc: "Hospital confirms, you show up, you get paid" },
              ].map((item, index) => (
                <div key={index} className="flex items-start gap-4">
                  <div className="h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-lg flex-shrink-0">
                    {item.step}
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground">{item.title}</h3>
                    <p className="text-sm text-muted-foreground">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-12 md:py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-md mx-auto text-center space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground">
              Ready to Work on Your Terms?
            </h2>
            <p className="text-muted-foreground">
              Join the waitlist and be first to access flexible shifts near you.
            </p>
            
            {isSubmitted ? (
              <div className="flex items-center justify-center gap-3 p-4 rounded-2xl bg-primary/10 border border-primary/20">
                <CheckCircle2 className="h-5 w-5 text-primary" />
                <span className="text-primary font-medium">You're on the list! 🎉</span>
              </div>
            ) : (
              <form onSubmit={handleWaitlistSubmit} className="space-y-3">
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    type="email"
                    placeholder="Your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="pl-12 h-14 text-base rounded-xl border-2"
                  />
                </div>
                <Button 
                  type="submit"
                  size="lg"
                  disabled={isSubmitting}
                  className="w-full h-14 text-base font-semibold rounded-xl"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      Join the Waitlist
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </>
                  )}
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Simple Footer */}
      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center">
          <MediBricksLogo variant="default" size="sm" />
          <p className="text-xs text-muted-foreground mt-4">
            © 2025 MediBricks
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Made with 💙 for healthcare heroes
          </p>
        </div>
      </footer>
    </div>
  );
}