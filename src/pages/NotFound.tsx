import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { navigateToPostShiftAuth } from "@/lib/post-shift-nav";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="flex items-center justify-center min-h-[calc(100vh-73px)]">
        <div className="text-center px-6">
          <h1 className="mb-4 text-4xl font-bold text-foreground">404</h1>
          <p className="mb-8 text-xl text-muted-foreground">Oops! Page not found</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button onClick={() => navigate("/")}>Return to Home</Button>
            <Button variant="outline" onClick={() => navigate("/jobs")}>
              Browse Jobs
            </Button>
            <Button variant="outline" onClick={() => navigateToPostShiftAuth(navigate)}>
              Post a shift
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
