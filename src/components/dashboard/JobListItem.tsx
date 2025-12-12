import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { calculateDistance, formatDistance, extractLocality } from "@/lib/distance";

interface JobListItemProps {
  job: any;
  isSelected: boolean;
  onClick: () => void;
  userLocation?: {
    latitude: number;
    longitude: number;
  } | null;
}

export default function JobListItem({ job, isSelected, onClick, userLocation }: JobListItemProps) {
  // Calculate distance if user location is available
  const distance = userLocation && job.hospital_profiles?.latitude && job.hospital_profiles?.longitude
    ? calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        job.hospital_profiles.latitude,
        job.hospital_profiles.longitude
      )
    : null;

  // Determine location display text
  const getLocationDisplay = () => {
    if (distance !== null) {
      return formatDistance(distance);
    }
    if (job.hospital_profiles?.address) {
      return extractLocality(job.hospital_profiles.address);
    }
    return job.hospital_profiles?.city || "Location not set";
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        "px-4 py-3.5 border-b border-border cursor-pointer transition-all duration-200",
        isSelected 
          ? "bg-accent border-l-4 border-l-primary" 
          : "hover:bg-muted/50 border-l-4 border-l-transparent"
      )}
    >
      {/* Job Title - Most Prominent */}
      <h3 className={cn(
        "text-[15px] font-semibold mb-1.5 line-clamp-2 leading-snug",
        isSelected ? "text-primary" : "text-foreground"
      )}>
        {job.title}
      </h3>

      {/* Company Name */}
      <div className="mb-1">
        <span className="text-sm text-muted-foreground">
          {job.hospital_profiles?.hospital_name || "Hospital"}
        </span>
      </div>

      {/* Location and Compensation in one line */}
      <div className="flex items-center gap-2 text-sm mb-1">
        <span className={distance !== null ? "text-primary font-medium" : "text-muted-foreground"}>
          {getLocationDisplay()}
        </span>
        <span className="text-muted-foreground">•</span>
        <span className="font-medium text-foreground">₹{job.compensation}/hour</span>
      </div>

      {/* Date and Time - Subtle */}
      <div className="text-xs text-muted-foreground">
        {format(new Date(job.shift_date), "MMM d")} • {job.shift_start_time.slice(0, 5)} - {job.shift_end_time.slice(0, 5)}
      </div>
    </div>
  );
}

