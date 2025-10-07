import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Building2, UserCircle, Briefcase, Clock, Shield, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import heroImage from "@/assets/hero-medical.jpg";

export default function Index() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-secondary/10" />
        <div className="container mx-auto px-4 py-20 relative">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h1 className="text-5xl md:text-6xl font-bold leading-tight">
                Connect Healthcare Providers & Professionals
              </h1>
              <p className="text-xl text-muted-foreground">
                ProntoMed Jobs is your trusted platform for temporary healthcare staffing. 
                Find qualified professionals or discover your next shift - all in one place.
              </p>
              <div className="flex flex-wrap gap-4">
                <Button size="lg" onClick={() => navigate("/auth")} className="shadow-lg">
                  Get Started
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                <Button size="lg" variant="outline" onClick={() => navigate("/auth")}>
                  Browse Jobs
                </Button>
              </div>
            </div>
            <div className="relative">
              <img
                src={heroImage}
                alt="Healthcare professionals"
                className="rounded-2xl shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">How ProntoMed Works</h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Whether you're a healthcare facility or a medical professional, 
            we make connecting simple and efficient.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Card className="border-2 hover:border-primary transition-colors">
            <CardContent className="pt-6">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <Briefcase className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Post or Find Jobs</h3>
              <p className="text-muted-foreground">
                Hospitals post temporary positions, professionals browse and apply to shifts that match their skills.
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 hover:border-primary transition-colors">
            <CardContent className="pt-6">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <Clock className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Quick Applications</h3>
              <p className="text-muted-foreground">
                Apply to positions in seconds. Hospitals review applications and select the best candidates.
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 hover:border-primary transition-colors">
            <CardContent className="pt-6">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Secure Platform</h3>
              <p className="text-muted-foreground">
                Your data is protected with enterprise-grade security. Focus on what matters - connecting talent with opportunity.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA Sections */}
      <section className="container mx-auto px-4 py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* For Hospitals */}
          <Card className="bg-gradient-to-br from-primary to-primary-hover text-primary-foreground">
            <CardContent className="p-8">
              <Building2 className="h-12 w-12 mb-4" />
              <h3 className="text-2xl font-bold mb-4">For Healthcare Facilities</h3>
              <p className="mb-6 opacity-90">
                Find qualified professionals for temporary shifts. Post jobs, review applications, 
                and fill positions quickly.
              </p>
              <Button 
                size="lg" 
                variant="secondary"
                onClick={() => navigate("/auth")}
                className="w-full"
              >
                Post a Job
              </Button>
            </CardContent>
          </Card>

          {/* For Professionals */}
          <Card className="bg-gradient-to-br from-secondary to-accent text-secondary-foreground">
            <CardContent className="p-8">
              <UserCircle className="h-12 w-12 mb-4" />
              <h3 className="text-2xl font-bold mb-4">For Healthcare Professionals</h3>
              <p className="mb-6 opacity-90">
                Browse temporary positions that match your specialization. Apply easily and manage 
                your applications in one place.
              </p>
              <Button 
                size="lg" 
                variant="outline"
                onClick={() => navigate("/auth")}
                className="w-full"
              >
                Find Jobs
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-card">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-muted-foreground">
            <p>&copy; 2025 ProntoMed Jobs. Connecting Healthcare Talent.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
