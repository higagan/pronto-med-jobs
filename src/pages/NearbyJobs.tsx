import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HospitalSignupForm } from "@/components/location/HospitalSignupForm";
import { DoctorDiscoveryList } from "@/components/location/DoctorDiscoveryList";
import Navigation from "@/components/Navigation";
import { Building2, Stethoscope } from "lucide-react";

export default function NearbyJobs() {
  const [activeTab, setActiveTab] = useState("discover");

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="container mx-auto px-6 md:px-8 py-10 md:py-12 max-w-xl">
        <h1 className="font-bold mb-8">MediBricks Location</h1>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="discover" className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4" />
              Find Shifts
            </TabsTrigger>
            <TabsTrigger value="register" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Register Hospital
            </TabsTrigger>
          </TabsList>

          <TabsContent value="discover">
            <DoctorDiscoveryList />
          </TabsContent>

          <TabsContent value="register">
            <HospitalSignupForm onSuccess={() => setActiveTab("discover")} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
