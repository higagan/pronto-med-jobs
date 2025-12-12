import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Edit, Save, User, Briefcase, Award, FileText, Loader2 } from "lucide-react";
import Navigation from "@/components/Navigation";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";

const SPECIALIZATIONS = [
  "Registered Nurse (RN)",
  "Licensed Practical Nurse (LPN)",
  "Nurse Practitioner (NP)",
  "Certified Nursing Assistant (CNA)",
  "Emergency Room Nurse",
  "ICU Nurse",
  "Pediatric Nurse",
  "Surgical Nurse",
  "Oncology Nurse",
  "Psychiatry Nurse",
  "Geriatric Nurse",
  "Cardiac Nurse",
  "Neonatal Nurse",
  "Critical Care Nurse",
  "Other"
];

export default function ProfessionalProfile() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [profileCompletion, setProfileCompletion] = useState(0);
  const [formData, setFormData] = useState({
    specialization: "",
    experience_years: "",
    qualifications: "",
    bio: "",
    full_name: "",
    phone: "",
  });

  const calculateProfileCompletion = (profData: any, userData: any) => {
    const fields = [
      userData?.full_name,
      userData?.phone,
      profData?.specialization,
      profData?.experience_years,
      profData?.qualifications,
      profData?.bio,
    ];
    const filledFields = fields.filter(field => field && field.toString().trim() !== "").length;
    return Math.round((filledFields / fields.length) * 100);
  };

  useEffect(() => {
    fetchProfile();
  }, [id]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      let professionalUserId = id;
      
      // If no ID provided, load current user's profile
      if (!id && user) {
        professionalUserId = user.id;
        setIsOwnProfile(true);
        setIsEditing(false);
      } else if (id && user && id === user.id) {
        setIsOwnProfile(true);
      }

      if (!professionalUserId) {
        toast({
          title: "Error",
          description: "Profile not found",
          variant: "destructive",
        });
        navigate("/dashboard");
        return;
      }

      // Fetch professional profile
      const { data: profData, error: profError } = await supabase
        .from("professional_profiles")
        .select("*")
        .eq("user_id", professionalUserId)
        .single();

      if (profError) throw profError;

      // Fetch user profile
      const { data: userData, error: userError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", professionalUserId)
        .single();

      if (userError) throw userError;

      setProfile(profData);
      setUserProfile(userData);
      setProfileCompletion(calculateProfileCompletion(profData, userData));
      setFormData({
        specialization: profData.specialization || "",
        experience_years: profData.experience_years?.toString() || "",
        qualifications: profData.qualifications || "",
        bio: profData.bio || "",
        full_name: userData.full_name || "",
        phone: userData.phone || "",
      });
    } catch (error: any) {
      console.error("Error fetching profile:", error);
      toast({
        title: "Error",
        description: "Failed to load profile",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Update professional profile
      const { error: profError } = await supabase
        .from("professional_profiles")
        .update({
          specialization: formData.specialization,
          experience_years: formData.experience_years ? parseInt(formData.experience_years) : null,
          qualifications: formData.qualifications,
          bio: formData.bio,
        })
        .eq("user_id", user.id);

      if (profError) throw profError;

      // Update user profile
      const { error: userError } = await supabase
        .from("profiles")
        .update({
          full_name: formData.full_name,
          phone: formData.phone,
        })
        .eq("id", user.id);

      if (userError) throw userError;

      toast({
        title: "Success",
        description: "Profile updated successfully",
      });

      setIsEditing(false);
      fetchProfile();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      {/* Header */}
      <header className="border-b bg-card shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-foreground">Professional Profile</h1>
                <p className="text-sm text-muted-foreground">{userProfile?.email}</p>
                <div className="flex items-center gap-3 mt-2">
                  <Progress value={profileCompletion} className="w-48 h-2" />
                  <span className="text-sm font-medium">
                    {profileCompletion}% Complete
                  </span>
                </div>
              </div>
            </div>
            {isOwnProfile && (
              <div className="flex gap-2">
                {isEditing ? (
                  <>
                    <Button variant="outline" onClick={() => {
                      setIsEditing(false);
                      fetchProfile();
                    }}>
                      Cancel
                    </Button>
                    <Button onClick={handleSave} disabled={saving}>
                      {saving ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="mr-2 h-4 w-4" />
                      )}
                      Save Changes
                    </Button>
                  </>
                ) : (
                  <Button onClick={() => setIsEditing(true)}>
                    <Edit className="mr-2 h-4 w-4" />
                    Edit Profile
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="space-y-6">
          {/* Personal Information */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                <CardTitle>Personal Information</CardTitle>
              </div>
              <CardDescription>Basic contact and identification details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isEditing ? (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="full_name">Full Name *</Label>
                    <Input
                      id="full_name"
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      placeholder="Enter your full name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="Enter your phone number"
                    />
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Full Name</Label>
                    <p className="font-medium">{userProfile?.full_name || "Not provided"}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Email</Label>
                    <p className="font-medium">{userProfile?.email}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Phone</Label>
                    <p className="font-medium">{userProfile?.phone || "Not provided"}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Professional Details */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-primary" />
                <CardTitle>Professional Details</CardTitle>
              </div>
              <CardDescription>Your expertise and experience</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isEditing ? (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="specialization">Specialization *</Label>
                    <Select
                      value={formData.specialization}
                      onValueChange={(value) => setFormData({ ...formData, specialization: value })}
                    >
                      <SelectTrigger id="specialization">
                        <SelectValue placeholder="Select your specialization" />
                      </SelectTrigger>
                      <SelectContent>
                        {SPECIALIZATIONS.map((spec) => (
                          <SelectItem key={spec} value={spec}>
                            {spec}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="experience_years">Years of Experience</Label>
                    <Input
                      id="experience_years"
                      type="number"
                      value={formData.experience_years}
                      onChange={(e) => setFormData({ ...formData, experience_years: e.target.value })}
                      placeholder="e.g., 5"
                    />
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Specialization</Label>
                    <div className="mt-1">
                      <Badge variant="secondary" className="text-base">
                        {profile?.specialization || "Not specified"}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Experience</Label>
                    <p className="font-medium">
                      {profile?.experience_years 
                        ? `${profile.experience_years} years` 
                        : "Not specified"}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Qualifications */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-primary" />
                <CardTitle>Qualifications</CardTitle>
              </div>
              <CardDescription>Certifications, licenses, and education</CardDescription>
            </CardHeader>
            <CardContent>
              {isEditing ? (
                <div className="space-y-2">
                  <Label htmlFor="qualifications">List your qualifications</Label>
                  <Textarea
                    id="qualifications"
                    value={formData.qualifications}
                    onChange={(e) => setFormData({ ...formData, qualifications: e.target.value })}
                    placeholder="e.g., BSN - Bachelor of Science in Nursing&#10;RN License - California Board of Nursing&#10;ACLS Certification"
                    rows={5}
                  />
                </div>
              ) : (
                <div className="whitespace-pre-wrap text-muted-foreground">
                  {profile?.qualifications || "No qualifications listed"}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Bio */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                <CardTitle>Professional Bio</CardTitle>
              </div>
              <CardDescription>Tell hospitals about yourself</CardDescription>
            </CardHeader>
            <CardContent>
              {isEditing ? (
                <div className="space-y-2">
                  <Label htmlFor="bio">Your professional bio</Label>
                  <Textarea
                    id="bio"
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    placeholder="Write a brief description of your professional background, skills, and what makes you a great healthcare professional..."
                    rows={6}
                  />
                </div>
              ) : (
                <div className="whitespace-pre-wrap text-muted-foreground">
                  {profile?.bio || "No bio provided"}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
