import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { savePostShiftIntent } from "@/lib/auth-redirect";

/** SPA entry for /post-a-shift — sets facility intent then routes to auth. */
export default function PostShiftEntry() {
  const navigate = useNavigate();

  useEffect(() => {
    savePostShiftIntent();
    navigate("/auth", { replace: true });
  }, [navigate]);

  return null;
}
