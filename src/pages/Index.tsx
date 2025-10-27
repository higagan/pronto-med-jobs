import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
  HeartPulse
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import heroImage from "@/assets/hero-medical.jpg";

export default function Index() {
  const navigate = useNavigate();

  const stats = [
    { label: "Active Professionals", value: "5,000+", icon: Users },
    { label: "Healthcare Facilities", value: "500+", icon: Building2 },
    { label: "Jobs Posted Monthly", value: "2,000+", icon: TrendingUp },
  ];

  const features = [
    {
      icon: Briefcase,
      title: "Smart Job Matching",
      description: "AI-powered matching connects the right professionals with the right opportunities instantly.",
    },
    {
      icon: Clock,
      title: "Instant Applications",
      description: "One-click applications with pre-filled profiles save time for both facilities and professionals.",
    },
    {
      icon: Shield,
      title: "Verified Credentials",
      description: "All professionals are verified with background checks and credential validation for your peace of mind.",
    },
    {
      icon: Zap,
      title: "Real-Time Updates",
      description: "Get instant notifications for new jobs, applications, and important updates on your dashboard.",
    },
    {
      icon: HeartPulse,
      title: "Healthcare Focus",
      description: "Purpose-built for healthcare staffing with industry-specific features and compliance tools.",
    },
    {
      icon: Sparkles,
      title: "Easy Management",
      description: "Intuitive dashboards make it simple to manage jobs, applications, and schedules in one place.",
    },
  ];

  const benefits = [
    "Complete your profile in under 5 minutes",
    "Browse jobs from verified healthcare facilities",
    "Track all applications in one dashboard",
    "Receive instant job match notifications",
    "Secure and compliant platform",
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold">ProntoMed Jobs</span>
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => navigate("/jobs")}>
              Browse Jobs
            </Button>
            <Button onClick={() => navigate("/auth")}>
              Get Started
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-background to-background" />
        <div className="absolute inset-0 bg-grid-pattern opacity-5" />
        
        <div className="container mx-auto px-4 py-24 lg:py-32 relative">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-8 animate-fade-in">
              <Badge className="w-fit" variant="secondary">
                <Sparkles className="h-3 w-3 mr-1" />
                Trusted by 500+ Healthcare Facilities
              </Badge>
              
              <h1 className="text-5xl md:text-7xl font-bold leading-tight tracking-tight">
                Connect Healthcare
                <span className="text-primary"> Providers </span>
                & Professionals
              </h1>
              
              <p className="text-xl text-muted-foreground leading-relaxed">
                The modern platform for temporary healthcare staffing. 
                Find qualified professionals or discover your next shift—seamlessly, securely, instantly.
              </p>
              
              <div className="flex flex-wrap gap-4">
                <Button 
                  size="lg" 
                  onClick={() => navigate("/auth")} 
                  className="text-lg h-14 px-8 shadow-lg hover:shadow-xl transition-shadow"
                >
                  Get Started Free
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  onClick={() => navigate("/jobs")}
                  className="text-lg h-14 px-8"
                >
                  Browse Jobs
                </Button>
              </div>

              {/* Quick Benefits */}
              <div className="flex flex-wrap gap-6 pt-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  <span>Free to join</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  <span>Verified facilities</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  <span>Instant matching</span>
                </div>
              </div>
            </div>

            <div className="relative lg:h-[600px] animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-accent/20 rounded-3xl blur-3xl" />
              <img
                src={heroImage}
                alt="Healthcare professionals collaborating"
                className="relative rounded-3xl shadow-2xl object-cover w-full h-full border border-border"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="border-y bg-muted/30">
        <div className="container mx-auto px-4 py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {stats.map((stat, index) => (
              <div 
                key={index} 
                className="flex items-center gap-4 justify-center animate-fade-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <stat.icon className="h-7 w-7 text-primary" />
                </div>
                <div>
                  <div className="text-3xl font-bold">{stat.value}</div>
                  <div className="text-sm text-muted-foreground">{stat.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-24">
        <div className="text-center mb-16 space-y-4">
          <Badge variant="secondary" className="mb-4">
            Features
          </Badge>
          <h2 className="text-4xl md:text-5xl font-bold">Everything You Need in One Platform</h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Built specifically for healthcare staffing with powerful features that make connecting effortless.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <Card 
              key={index} 
              className="border-2 hover:border-primary transition-all duration-300 hover:shadow-lg group animate-fade-in"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <CardContent className="p-8">
                <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <feature.icon className="h-7 w-7" />
                </div>
                <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-muted/30 py-24">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16 space-y-4">
            <Badge variant="secondary">
              Simple Process
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold">Get Started in Minutes</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Whether you're hiring or looking for work, our streamlined process makes it easy.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-5xl mx-auto">
            {/* For Professionals */}
            <div className="space-y-6">
              <div className="flex items-center gap-3 mb-8">
                <UserCircle className="h-8 w-8 text-primary" />
                <h3 className="text-2xl font-bold">For Professionals</h3>
              </div>
              {benefits.map((benefit, index) => (
                <div key={index} className="flex items-start gap-4 animate-fade-in" style={{ animationDelay: `${index * 0.1}s` }}>
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-1">
                    <CheckCircle2 className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-lg">{benefit}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* For Facilities */}
            <div className="space-y-6">
              <div className="flex items-center gap-3 mb-8">
                <Building2 className="h-8 w-8 text-primary" />
                <h3 className="text-2xl font-bold">For Facilities</h3>
              </div>
              {[
                "Post jobs in less than 2 minutes",
                "Access a pool of verified professionals",
                "Review applications with detailed profiles",
                "Fill positions 3x faster than traditional methods",
                "Manage all your staffing needs in one place",
              ].map((benefit, index) => (
                <div key={index} className="flex items-start gap-4 animate-fade-in" style={{ animationDelay: `${index * 0.1}s` }}>
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-1">
                    <CheckCircle2 className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-lg">{benefit}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-24">
        <div className="relative overflow-hidden rounded-3xl">
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary-hover to-primary opacity-90" />
          <div className="absolute inset-0 bg-grid-pattern opacity-10" />
          
          <div className="relative px-8 py-20 md:py-28 text-center text-primary-foreground">
            <Badge className="mb-6 bg-primary-foreground/20 text-primary-foreground border-primary-foreground/30">
              Join Today
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Ready to Transform Your Healthcare Staffing?
            </h2>
            <p className="text-xl mb-10 max-w-2xl mx-auto opacity-90">
              Join thousands of healthcare professionals and facilities already using ProntoMed Jobs.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Button 
                size="lg" 
                variant="secondary"
                onClick={() => navigate("/auth")}
                className="text-lg h-14 px-8"
              >
                Get Started Free
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={() => navigate("/jobs")}
                className="text-lg h-14 px-8 bg-transparent border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary"
              >
                View Available Jobs
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-muted/30">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <HeartPulse className="h-6 w-6 text-primary" />
                <span className="font-bold text-lg">ProntoMed Jobs</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Connecting healthcare talent with opportunities.
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">For Professionals</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="/jobs" className="hover:text-primary transition-colors">Browse Jobs</a></li>
                <li><a href="/auth" className="hover:text-primary transition-colors">Create Profile</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">For Facilities</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="/auth" className="hover:text-primary transition-colors">Post a Job</a></li>
                <li><a href="/auth" className="hover:text-primary transition-colors">Find Talent</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Contact</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t pt-8 text-center text-sm text-muted-foreground">
            <p>&copy; 2025 ProntoMed Jobs. All rights reserved. Connecting Healthcare Talent.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
