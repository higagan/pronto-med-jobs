import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import MediBricksLogo from "@/components/MediBricksLogo";

export default function Navigation() {
  const navigate = useNavigate();

  return (
    <nav className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur-xl shadow-md border-primary/10">
      <div className="container mx-auto px-6 py-5 flex items-center justify-between">
        <div 
          className="flex items-center gap-3 cursor-pointer" 
          onClick={() => navigate("/")}
        >
          <MediBricksLogo variant="default" size="md" className="cursor-pointer" />
        </div>
        <div className="flex gap-3">
          <Button variant="ghost" onClick={() => navigate("/jobs")} size="lg" className="font-semibold">
            Browse Jobs
          </Button>
          <Button onClick={() => navigate("/auth")} size="lg" className="bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-md hover:shadow-lg">
            Get Started
          </Button>
        </div>
      </div>
    </nav>
  );
}

