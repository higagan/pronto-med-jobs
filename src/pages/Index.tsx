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
              
              <h1 className="text-5xl md:text-6xl font-bold leading-tight tracking-tight">
                Find Qualified Healthcare Professionals for 
                <span className="text-primary"> Any Shift </span>
                — Instantly
              </h1>
              
              <p className="text-xl text-muted-foreground leading-relaxed">
                Hospitals post locum shifts. Doctors and nurses apply, work, and get rated — all in one secure platform.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Button 
                  size="lg" 
                  onClick={() => navigate("/auth")} 
                  className="text-lg h-14 px-8 shadow-lg hover:shadow-xl transition-shadow group"
                >
                  <Building2 className="mr-2 h-5 w-5" />
                  Post a Job (For Hospitals)
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  onClick={() => navigate("/auth")}
                  className="text-lg h-14 px-8 group"
                >
                  <UserCircle className="mr-2 h-5 w-5" />
                  Find Shifts (For Professionals)
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </div>

              {/* Trust Indicators */}
              <div className="flex flex-wrap gap-6 pt-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  <span>Verified professionals</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  <span>Secure payments</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  <span>Rated system</span>
                </div>
              </div>
            </div>

            <div className="relative lg:h-[600px] animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-accent/20 rounded-3xl blur-3xl" />
              <img
                src={heroImage}
                alt="Healthcare professionals collaborating with hospital staff"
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

      {/* How It Works */}
      <section className="container mx-auto px-4 py-24">
        <div className="text-center mb-16 space-y-4">
          <Badge variant="secondary">
            Simple Process
          </Badge>
          <h2 className="text-4xl md:text-5xl font-bold">How It Works</h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Three simple steps to connect hospitals with healthcare professionals.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <div className="text-center space-y-4 animate-fade-in">
            <div className="mx-auto h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mb-6">
              <Briefcase className="h-10 w-10 text-primary" />
            </div>
            <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold mb-2">
              1
            </div>
            <h3 className="text-xl font-bold">Post Open Shifts</h3>
            <p className="text-muted-foreground">
              Hospitals post open shifts with date, role, and department details.
            </p>
          </div>

          <div className="text-center space-y-4 animate-fade-in" style={{ animationDelay: '0.1s' }}>
            <div className="mx-auto h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mb-6">
              <Users className="h-10 w-10 text-primary" />
            </div>
            <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold mb-2">
              2
            </div>
            <h3 className="text-xl font-bold">Professionals Apply</h3>
            <p className="text-muted-foreground">
              Verified professionals browse available shifts and apply instantly.
            </p>
          </div>

          <div className="text-center space-y-4 animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <div className="mx-auto h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mb-6">
              <CheckCircle2 className="h-10 w-10 text-primary" />
            </div>
            <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold mb-2">
              3
            </div>
            <h3 className="text-xl font-bold">Match & Rate</h3>
            <p className="text-muted-foreground">
              Get matched, complete the shift, and build your reputation through ratings.
            </p>
          </div>
        </div>
      </section>

      {/* For Hospitals Section */}
      <section className="bg-muted/30 py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <div className="space-y-8">
                <div className="space-y-4">
                  <Badge variant="secondary">
                    For Hospitals & Clinics
                  </Badge>
                  <h2 className="text-4xl md:text-5xl font-bold">Manage Staffing Gaps Efficiently</h2>
                  <p className="text-xl text-muted-foreground">
                    Post verified short-term or on-duty jobs and connect with qualified candidates instantly.
                  </p>
                </div>

                <div className="space-y-6">
                  {[
                    { icon: Briefcase, title: "Post Verified Jobs", desc: "Create job listings for short-term or locum positions in minutes." },
                    { icon: Users, title: "Review Qualified Candidates", desc: "Access detailed profiles and ratings of verified healthcare professionals." },
                    { icon: Clock, title: "Fill Positions Fast", desc: "Match with the right candidates 3x faster than traditional methods." },
                    { icon: Shield, title: "Build Relationships", desc: "Rate professionals and build long-term staffing partnerships." },
                  ].map((item, index) => (
                    <div key={index} className="flex items-start gap-4 animate-fade-in" style={{ animationDelay: `${index * 0.1}s` }}>
                      <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <item.icon className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold mb-1">{item.title}</h3>
                        <p className="text-muted-foreground">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <Button 
                  size="lg" 
                  onClick={() => navigate("/auth")}
                  className="text-lg h-14 px-8"
                >
                  <Building2 className="mr-2 h-5 w-5" />
                  Start Hiring
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </div>

              <div className="relative lg:h-[500px]">
                <Card className="border-2 p-8 shadow-xl">
                  <div className="space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                        <Building2 className="h-8 w-8 text-primary" />
                      </div>
                      <div>
                        <h4 className="font-bold text-lg">City General Hospital</h4>
                        <p className="text-sm text-muted-foreground">Posted 2 hours ago</p>
                      </div>
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold mb-2">Emergency Room Nurse</h3>
                      <p className="text-muted-foreground">Night shift, 3 days needed</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge>Full-time</Badge>
                      <Badge>Urgent</Badge>
                      <Badge>Verified</Badge>
                    </div>
                    <div className="pt-4 border-t">
                      <p className="text-sm text-muted-foreground mb-4">24 qualified professionals applied</p>
                      <Button className="w-full">Review Applications</Button>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* For Professionals Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <div className="relative lg:h-[500px] order-2 lg:order-1">
                <Card className="border-2 p-8 shadow-xl">
                  <div className="space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                        <UserCircle className="h-8 w-8 text-primary" />
                      </div>
                      <div>
                        <h4 className="font-bold text-lg">Dr. Sarah Johnson</h4>
                        <p className="text-sm text-muted-foreground">ER Specialist • 8 years exp.</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-primary" />
                        <span className="text-sm">Verified credentials</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-primary" />
                        <span className="text-sm">4.9★ rating (124 reviews)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-primary" />
                        <span className="text-sm">42 shifts completed</span>
                      </div>
                    </div>
                    <div className="pt-4 border-t">
                      <h4 className="font-semibold mb-3">Available Shifts Nearby</h4>
                      <div className="space-y-2">
                        <div className="p-3 bg-muted rounded-lg text-sm">
                          <p className="font-medium">City General - ER Nurse</p>
                          <p className="text-muted-foreground">Tonight, 11pm - 7am</p>
                        </div>
                        <Button variant="outline" className="w-full">Browse All Shifts</Button>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>

              <div className="space-y-8 order-1 lg:order-2">
                <div className="space-y-4">
                  <Badge variant="secondary">
                    For Healthcare Professionals
                  </Badge>
                  <h2 className="text-4xl md:text-5xl font-bold">Find Flexible Shifts That Fit Your Schedule</h2>
                  <p className="text-xl text-muted-foreground">
                    Browse locum opportunities, get paid for quality work, and build your professional reputation.
                  </p>
                </div>

                <div className="space-y-6">
                  {[
                    { icon: Briefcase, title: "Find Perfect Shifts", desc: "Browse locum and temporary positions that match your availability and expertise." },
                    { icon: Zap, title: "Get Paid Fairly", desc: "Competitive rates for flexible work with secure, timely payments." },
                    { icon: TrendingUp, title: "Build Your Profile", desc: "Showcase your credentials, experience, and collect verified reviews." },
                    { icon: Shield, title: "Work with Confidence", desc: "All facilities are verified and positions are backed by secure contracts." },
                  ].map((item, index) => (
                    <div key={index} className="flex items-start gap-4 animate-fade-in" style={{ animationDelay: `${index * 0.1}s` }}>
                      <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <item.icon className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold mb-1">{item.title}</h3>
                        <p className="text-muted-foreground">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <Button 
                  size="lg" 
                  onClick={() => navigate("/auth")}
                  className="text-lg h-14 px-8"
                >
                  <UserCircle className="mr-2 h-5 w-5" />
                  Start Finding Shifts
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-muted/30 py-24">
        <div className="container mx-auto px-4">
          <div className="relative overflow-hidden rounded-3xl max-w-4xl mx-auto">
            <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary to-primary/90" />
            <div className="absolute inset-0 bg-grid-pattern opacity-10" />
            
            <div className="relative px-8 py-20 md:py-28 text-center text-primary-foreground">
              <Badge className="mb-6 bg-primary-foreground/20 text-primary-foreground border-primary-foreground/30">
                Join Today
              </Badge>
              <h2 className="text-4xl md:text-5xl font-bold mb-6">
                Join the Future of Flexible Healthcare Staffing
              </h2>
              <p className="text-xl mb-10 max-w-2xl mx-auto opacity-90">
                Whether you're a hospital looking for qualified staff or a professional seeking flexible shifts, get started today.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  size="lg" 
                  variant="secondary"
                  onClick={() => navigate("/auth")}
                  className="text-lg h-14 px-8 group"
                >
                  <Building2 className="mr-2 h-5 w-5" />
                  Start as a Hospital
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
                <Button 
                  size="lg" 
                  variant="outline"
                  onClick={() => navigate("/auth")}
                  className="text-lg h-14 px-8 bg-transparent border-2 border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary group"
                >
                  <UserCircle className="mr-2 h-5 w-5" />
                  Start as a Professional
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </div>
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
