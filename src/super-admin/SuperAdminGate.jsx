import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import SuperAdminApp from "./SuperAdminApp";

const GATE_TOKEN = import.meta.env.VITE_SA_GATE_TOKEN || "";
const STORAGE_KEY = "dm_sa_gate_unlocked";

export default function SuperAdminGate() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [unlocked, setUnlocked] = useState(() => {
    if (!GATE_TOKEN) return true;
    return sessionStorage.getItem(STORAGE_KEY) === "1";
  });

  useEffect(() => {
    if (!GATE_TOKEN) return;
    const queryGate = searchParams.get("gate");
    if (queryGate && queryGate === GATE_TOKEN) {
      sessionStorage.setItem(STORAGE_KEY, "1");
      setUnlocked(true);
      searchParams.delete("gate");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  if (!unlocked) {
    return (
      <div className="min-h-[100dvh] bg-[#F4F7FA] flex flex-col items-center justify-center px-4 text-center font-sans">
        <p className="text-6xl font-bold text-slate-300">404</p>
        <h1 className="mt-3 text-xl font-bold text-slate-800">
          Page Not Found
        </h1>
        <p className="mt-1.5 text-sm text-slate-500 max-w-sm">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#0056D2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0044A8] transition"
        >
          Go to Home
        </Link>
      </div>
    );
  }

  return <SuperAdminApp />;
}