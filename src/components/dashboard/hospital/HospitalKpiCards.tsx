import { Card, CardContent } from "@/components/ui/card";
import { Briefcase, CheckCircle2, Clock, Users } from "lucide-react";

export function HospitalKpiCards({
  totalShifts,
  openShifts,
  filledShifts,
  totalApplicants,
}: {
  totalShifts: number;
  openShifts: number;
  filledShifts: number;
  totalApplicants: number;
}) {
  const cards = [
    {
      label: "Total Shifts",
      value: totalShifts,
      hint: "All time posted",
      icon: Briefcase,
      valueClass: "text-foreground",
    },
    {
      label: "Open Shifts",
      value: openShifts,
      hint: "Actively seeking staff",
      icon: Clock,
      valueClass: "text-warning",
    },
    {
      label: "Filled Shifts",
      value: filledShifts,
      hint: "Successfully covered",
      icon: CheckCircle2,
      valueClass: "text-success",
    },
    {
      label: "Total Applicants",
      value: totalApplicants,
      hint: "Across all shifts",
      icon: Users,
      valueClass: "text-foreground",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.label} className="border shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{card.label}</p>
                  <p className={`text-3xl font-bold mt-1 tabular-nums ${card.valueClass}`}>
                    {card.value}
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">{card.hint}</p>
                </div>
                <div className="rounded-lg bg-muted p-2">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
