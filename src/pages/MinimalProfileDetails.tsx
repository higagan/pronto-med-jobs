import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { track } from "@/lib/product-analytics";
import { supabase } from "@/integrations/supabase/client";
import { buildPostAuthReturnUrl, clearAuthRedirect, resolveReturnPath } from "@/lib/auth-redirect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Building2, UserCircle, FileText } from "lucide-react";
import Navigation from "@/components/Navigation";
import { HEALTHCARE_ROLE_CATEGORIES, SPECIALTIES_BY_ROLE, type HealthcareRoleCategory } from "@/lib/healthcare-roles";

type UserRole = "hospital" | "professional";

export default function MinimalProfileDetails() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>("professional");
  const [fullName, setFullName] = useState("");
  const [roleCategory, setRoleCategory] = useState<HealthcareRoleCategory | "">("");
  const [specialization, setSpecialization] = useState("");
  const [licenseId, setLicenseId] = useState("");
  const [experienceYears, setExperienceYears] = useState("");
  const [phone, setPhone] = useState("");
  // Phone-auth users already have a number on the account; email/Google users don't.
  const [accountHasPhone, setAccountHasPhone] = useState(true);

  const specialtyOptions = roleCategory ? SPECIALTIES_BY_ROLE[roleCategory] : [];

  useEffect(() => {
    // Check if user is logged in
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
      } else {
        setAccountHasPhone(!!session.user.phone);
        track("profile_started", { path: "/complete-profile" });
      }
    });
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("No user found");

      // Check if profile already exists
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", user.id)
        .single();

      // Update or create profile
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          full_name: fullName,
          email: user.email || null,
          phone: user.phone || phone.trim() || null,
        });

      if (profileError) throw profileError;

      // Check if role already exists
      const { data: existingRole } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .single();

      // Create or update user role
      if (!existingRole) {
        const { error: roleError } = await supabase
          .from("user_roles")
          .insert({
            user_id: user.id,
            role: selectedRole,
          });

        if (roleError) throw roleError;
      }

      // Create or update role-specific profile
      if (selectedRole === "hospital") {
        track("hospital_signup_started", { source: "complete_profile" });
        const { error: hospitalError } = await supabase
          .from("hospital_profiles")
          .upsert({
            user_id: user.id,
            hospital_name: fullName,
          });

        if (hospitalError) throw hospitalError;
        track("hospital_signup_completed", { source: "complete_profile" });
      } else {
        const { error: professionalError } = await supabase
          .from("professional_profiles")
          .upsert({
            user_id: user.id,
            specialization: specialization || roleCategory || "General",
            experience_years: experienceYears ? parseInt(experienceYears) : null,
            qualifications: licenseId || null,
          });

        if (professionalError) throw professionalError;
      }

      track("profile_started", { path: "/complete-profile", source: "submit" });
      track("profile_completed", {
        role: selectedRole,
        hasLicense: !!licenseId,
        hasExperience: !!experienceYears,
      });

      toast({
        title: "Profile completed!",
        description: "Your profile has been set up successfully.",
      });

      // Return to the original job page if the user came via a job link
      const destination = buildPostAuthReturnUrl(resolveReturnPath());
      clearAuthRedirect();
      navigate(destination);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to complete profile",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="bg-gradient-to-br from-primary/5 via-background to-secondary/5 flex items-center justify-center p-4 min-h-[calc(100vh-73px)]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,hsl(217_91%_60%/.08),transparent_70%)] pointer-events-none"></div>
      <Card className="w-full max-w-md shadow-xl border-2 border-primary/20 relative z-10">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent text-center">Complete Your Profile</CardTitle>
          <CardDescription className="text-center">
            We need a few details to get you started
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-sm font-medium">Full Name</Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="h-11"
              />
            </div>

            {!accountHasPhone && (
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-medium">Phone number</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="e.g. 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required={selectedRole === "professional"}
                  className="h-11"
                />
                <p className="text-xs text-muted-foreground">
                  Facilities use this to reach you about shifts. Never shown publicly.
                </p>
              </div>
            )}

            <div className="space-y-3">
              <Label className="text-sm font-medium">Primary Role</Label>
              <RadioGroup value={selectedRole} onValueChange={(value) => setSelectedRole(value as UserRole)}>
                <div className="flex items-center space-x-3 p-4 border-2 rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="professional" id="professional" />
                  <Label htmlFor="professional" className="flex items-center cursor-pointer flex-1">
                    <UserCircle className="mr-3 h-5 w-5 text-primary" />
                    <div>
                      <div className="font-medium">Healthcare Professional</div>
                      <div className="text-xs text-muted-foreground">Find and apply for shifts</div>
                    </div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-4 border-2 rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="hospital" id="hospital" />
                  <Label htmlFor="hospital" className="flex items-center cursor-pointer flex-1">
                    <Building2 className="mr-3 h-5 w-5 text-primary" />
                    <div>
                      <div className="font-medium">Healthcare Facility</div>
                      <div className="text-xs text-muted-foreground">Post jobs and find staff</div>
                    </div>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {selectedRole === "professional" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Role</Label>
                    <Select
                      value={roleCategory}
                      onValueChange={(value) => {
                        const role = value as HealthcareRoleCategory;
                        setRoleCategory(role);
                        setSpecialization(SPECIALTIES_BY_ROLE[role][0] ?? "");
                      }}
                    >
                      <SelectTrigger className="h-11">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        {HEALTHCARE_ROLE_CATEGORIES.map((role) => (
                          <SelectItem key={role} value={role}>{role}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Specialization</Label>
                    <Select
                      value={specialization}
                      onValueChange={setSpecialization}
                      disabled={!roleCategory}
                    >
                      <SelectTrigger className="h-11">
                        <SelectValue placeholder={roleCategory ? "Select specialty" : "Pick role first"} />
                      </SelectTrigger>
                      <SelectContent>
                        {specialtyOptions.map((spec) => (
                          <SelectItem key={spec} value={spec}>{spec}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="license" className="text-sm font-medium">Registration / License number</Label>
                  <div className="relative">
                    <FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      id="license"
                      type="text"
                      placeholder="e.g. State Medical Council reg. no."
                      value={licenseId}
                      onChange={(e) => setLicenseId(e.target.value)}
                      className="h-11 pl-10"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Used to verify your credentials. Kept private until you apply.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="experience" className="text-sm font-medium">Years of experience (optional)</Label>
                  <Input
                    id="experience"
                    type="number"
                    placeholder="e.g., 5"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    min="0"
                    className="h-11"
                  />
                </div>
              </>
            )}

            <Button type="submit" className="w-full h-11 bg-primary hover:bg-primary-hover text-primary-foreground" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Complete Profile
            </Button>
          </form>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}

