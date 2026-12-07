import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const SUPER_ADMIN_ROUTE =
  import.meta.env.VITE_SUPER_ADMIN_PATH || "/ms-cp-9x7k2v";
const GATE_TOKEN = import.meta.env.VITE_SA_GATE_TOKEN || "";

export default function SuperAdminShortcutListener() {
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Alt + Shift + S (No browser tab-search conflict)
      const isTrigger =
        e.altKey && e.shiftKey && e.key.toLowerCase() === "s";

      if (!isTrigger) return;

      e.preventDefault();
      e.stopPropagation();

      if (GATE_TOKEN) {
        sessionStorage.setItem("dm_sa_gate_unlocked", "1");
      }
      navigate(SUPER_ADMIN_ROUTE, { replace: true });
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [navigate]);

  return null;
}