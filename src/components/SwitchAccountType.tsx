import { useState } from "react";
import { Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { switchAccountType } from "@/lib/onboarding";
import type { UserRole } from "@/lib/onboarding-status";

/** For people who picked the wrong account type and haven't used it yet. */
export function SwitchAccountType({ current }: { current: UserRole }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [working, setWorking] = useState(false);
  const target: UserRole = current === "hospital" ? "professional" : "hospital";
  const targetLabel = target === "hospital" ? "hospital or clinic" : "healthcare professional";

  const handleSwitch = async () => {
    setWorking(true);
    try {
      await switchAccountType(target);
    } catch (error) {
      toast({
        title: "Couldn't switch account",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
      setWorking(false);
      setOpen(false);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm">
      <p className="text-muted-foreground">
        This is a {current === "hospital" ? "hospital or clinic" : "healthcare professional"} account.
        Signed up as the wrong type?
      </p>
      <Button variant="outline" size="sm" className="flex-shrink-0" onClick={() => setOpen(true)}>
        Switch account type
      </Button>

      <AlertDialog open={open} onOpenChange={(next) => !working && setOpen(next)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Switch to a {targetLabel} account?</AlertDialogTitle>
            <AlertDialogDescription>
              This clears your current profile details and asks for new ones. You can only switch
              before {current === "hospital" ? "posting a shift" : "applying for a shift"}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={working}>Cancel</AlertDialogCancel>
            <Button onClick={handleSwitch} disabled={working}>
              {working && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Switch account
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
