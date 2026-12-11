import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Outlet, useLocation, useNavigate, Navigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";

// --- Firebase Imports ---
import { auth } from "./firebase"; 
import { onAuthStateChanged, signOut } from "firebase/auth";

// Components
import LandingPage from "./components/LandingPage";
import LoadingScreen from "./components/LoadingScreen";
import About from "./components/About"; 
import Sidebar from "./components/Sidebar"; 
import ChatInterface from "./components/ChatInterface";
import DashboardLayout from "./components/DashboardLayout"; 
import Footer from "./components/Footer";
import Header from "./components/Header"; 

// Pages
import Features from "./pages/Features";
import Pricing from "./pages/Pricing";
import HowItWorks from "./pages/HowItWorks";
import Login from "./pages/Login";
import Signup from "./pages/Signup"; 
import ForgotPassword from "./pages/ForgotPassword"; 
import OTPVerify from "./pages/OtpVerify";
import NewPassword from "./pages/NewPassword";
import ContactSupport from "./pages/ContactSupport";
import UploadDocuments from "./pages/UploadDocument";
import ChatWorspace from "./pages/ChatWorkspace";

// Platform Info Pages
import Platform from "./pages/PlatformOverview";
import KnowledgeCenter from "./pages/KnowledgeCentre";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsConditions from "./pages/TermsConditions";

// 🔴 DASHBOARD & SETTINGS PAGES
import MainDashboard from "./pages/MainDashboard"; 
import DashboardSettings from "./components/DashboardSettings"; 
import Help from "./pages/Help";

// 🚀 TRAINER LAYOUT & PLACEHOLDERS
import TrainerLayout from "./layouts/TrainerLayout";
import TrainerDashboard from "./pages/TrainerDashboard";

// 🏛️ INSTITUTION / COLLEGE ADMIN SHELL (Renders Overview, Students, Batches & Settings via URL)
import AdminDashboard from "./admin/AdminDashboard";

// 🛡️ SUPER ADMIN COMMAND CENTER 
import SuperAdminShortcutListener from "./super-admin/SuperAdminShortcutListener";
import SuperAdminGate from "./super-admin/SuperAdminGate";

const SUPER_ADMIN_ROUTE =
  import.meta.env.VITE_SUPER_ADMIN_PATH || "/ms-cp-9x7k2v";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV
    ? "http://127.0.0.1:8000"
    : "https://documind-backend-84cf.onrender.com")
).replace(/\/$/, "");

const ContentStudio = () => <div className="p-6 text-2xl font-bold text-slate-800">AI Content Studio</div>;
const AiBehavior = () => <div className="p-6 text-2xl font-bold text-slate-800">AI Behavior Control</div>;
const StudentList = () => <div className="p-6 text-2xl font-bold text-slate-800">Student Management</div>;
const AnalyticsPage = () => <div className="p-6 text-2xl font-bold text-slate-800">Performance Analytics</div>;

// 🛡️ GLOBAL REAL-TIME ACCOUNT SUSPENSION GUARD (Role-Aware: Super Admin / College Admin / Trainer)
const AccountStatusGuard = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [suspendedNotice, setSuspendedNotice] = useState("");

  useEffect(() => {
    if (pathname.startsWith(SUPER_ADMIN_ROUTE)) return;

    let cancelled = false;

    const resolveSuspensionMessage = (data) => {
      const detail = String(data?.detail || data?.message || "");
      const actorRole = String(
        data?.suspended_by_role || data?.actor_role || ""
      ).toLowerCase();
      const actorName = data?.suspended_by_name || data?.college_name || "";

      if (actorRole === "super_admin" || /super[\s_-]*admin/i.test(detail)) {
        return "Your account has been suspended by Super Admin. Please contact platform support.";
      }
      if (
        actorRole === "trainer" ||
        actorRole === "super_trainer" ||
        /super[\s_-]*trainer|trainer|faculty/i.test(detail)
      ) {
        return `Your account has been suspended by ${
          actorName ? `${actorName} (Trainer)` : "Super Trainer"
        }. Please contact your instructor.`;
      }
      if (
        actorRole === "admin" ||
        actorRole === "college_admin" ||
        /college[\s_-]*admin|institution[\s_-]*admin|by admin/i.test(detail)
      ) {
        return `Your account has been suspended by ${
          actorName ? `${actorName} Admin` : "College Admin"
        }. Please contact your institution administration.`;
      }

      const cleaned = detail.replace(/^ACCOUNT_SUSPENDED[:\s-]*/i, "").trim();
      if (cleaned && !cleaned.toLowerCase().includes("deactivated")) {
        return cleaned;
      }

      return "Your account has been suspended by your Administrator. Please contact support.";
    };

    const verifyActiveStatus = async (firebaseUser) => {
      if (!firebaseUser?.email || cancelled) return;
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/sync`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            firebase_uid: firebaseUser.uid,
            email: firebaseUser.email,
            name: firebaseUser.displayName || "DocuMind User",
          }),
        });

        if (res.status === 403) {
          const data = await res.json().catch(() => ({}));
          const detail = String(data?.detail || "");
          if (
            detail.includes("ACCOUNT_SUSPENDED") ||
            detail.toLowerCase().includes("deactivated") ||
            detail.toLowerCase().includes("suspended")
          ) {
            const dynamicMsg = resolveSuspensionMessage(data);
            await signOut(auth).catch(() => {});
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            sessionStorage.setItem("suspension_notice", dynamicMsg);
            if (!cancelled) {
              setSuspendedNotice(dynamicMsg);
              if (pathname !== "/login") {
                navigate("/login?suspended=1", { replace: true });
              }
            }
          }
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        verifyActiveStatus(user);
      }
    });

    const intervalId = setInterval(() => {
      if (auth.currentUser) {
        verifyActiveStatus(auth.currentUser);
      }
    }, 5000);

    const handleFocus = () => {
      if (auth.currentUser) {
        verifyActiveStatus(auth.currentUser);
      }
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      cancelled = true;
      unsubscribe();
      clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
    };
  }, [pathname, navigate]);

  if (!suspendedNotice) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[9999] max-w-md w-[92%] rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-800 shadow-lg flex items-center justify-between gap-3">
      <span>
        <strong>Account Suspended:</strong> {suspendedNotice}
      </span>
      <button
        onClick={() => {
          sessionStorage.removeItem("suspension_notice");
          setSuspendedNotice("");
        }}
        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold shrink-0 cursor-pointer"
      >
        OK
      </button>
    </div>
  );
};

// 🚀 SMART SCROLL TO TOP (Hash Support Ke Saath)
const ScrollToTop = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      setTimeout(() => {
        const id = hash.replace('#', '');
        const element = document.getElementById(id);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    }
  }, [pathname, hash]);

  return null;
};

// 🚀 MAIN HOME FLOW (Landing -> Loading -> Chat)
function HomeFlow() {
  const [view, setView] = useState("landing"); 
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
      } else {
        setCurrentUser(null);
      }
    });
    return () => unsubscribe();
  }, []);

  return (
    <AnimatePresence mode="wait">
      {view === "landing" && (
        <motion.div 
          key="landing" 
          exit={{ opacity: 0, y: -20 }} 
          transition={{ duration: 0.5 }} 
          className="flex flex-col min-h-screen w-full"
        >
          <Header />
          <main className="flex-1 w-full">
            <LandingPage onStart={() => setView("loading")} />
          </main>
          <Footer />
        </motion.div>
      )}

      {view === "loading" && (
        <LoadingScreen onComplete={() => setView("dashboard")} />
      )}

      {view === "dashboard" && (
        <motion.div 
          key="dashboard" 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          transition={{ duration: 1 }} 
          className="flex h-screen w-full relative z-10 overflow-hidden bg-[#F4F7FA]"
        >
          <Sidebar isOpen={isSidebarOpen} closeSidebar={() => setIsSidebarOpen(false)} />
          <ChatInterface 
             openSidebar={() => setIsSidebarOpen(true)} 
             userName={currentUser?.displayName || "MANAS singh"} 
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// 🚀 PUBLIC LAYOUT (Header + Footer ke Saath)
function PublicLayout() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <div className="flex-1 w-full max-w-[100vw] overflow-x-hidden">
        <Outlet /> 
      </div>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <ScrollToTop />
      <AccountStatusGuard />
      <SuperAdminShortcutListener />
      <div className="font-sans overflow-x-hidden min-h-screen selection:bg-[#0056D2] selection:text-white">
        <Routes>
          
          {/* 🚀 FULL SCREEN ANIMATED ROUTE (Landing -> Chat) */}
          <Route path="/" element={<HomeFlow />} />
          
          {/* 🚀 PUBLIC ROUTES  */}
          <Route element={<PublicLayout />}>
             <Route path="/about" element={<About />} /> 
             <Route path="/platform" element={<Platform />} />
             <Route path="/features" element={<Features />} />
             <Route path="/pricing" element={<Pricing />} />
             <Route path="/how-it-works" element={<HowItWorks />} />
             <Route path="/support" element={<ContactSupport />} />
             <Route path="/knowledge-center" element={<KnowledgeCenter />} />
             <Route path="/privacy-policy" element={<PrivacyPolicy />} />
             <Route path="/terms-conditions" element={<TermsConditions />} />
          </Route>

          {/* 🚀 STANDALONE PUBLIC ROUTES  */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} /> 
          <Route path="/forgot-password" element={<ForgotPassword />} /> 
          <Route path="/otp-verify" element={<OTPVerify />} />
          <Route path="/new-password" element={<NewPassword />} />
          
          {/* ========================================== */}
          {/* 🔴 PRIVATE LEARNER DASHBOARD ROUTES */}
          {/* ========================================== */}
          <Route path="/dashboard" element={<MainDashboard />} />
          <Route path="/upload" element={<UploadDocuments />} />
          <Route path="/chat" element={<ChatWorspace />} />
          <Route path="/settings" element={<DashboardSettings />} />
          <Route path="/help" element={<Help />} />

          {/* ========================================== */}
          {/* 🚀 TRAINER / TEACHER ROUTES */}
          {/* ========================================== */}
          <Route path="/trainer" element={<TrainerLayout />}>
            <Route index element={<Navigate to="/trainer/dashboard" replace />} />
            <Route path="dashboard" element={<TrainerDashboard />} />
            <Route path="classes" element={<div className="p-6 text-2xl font-bold text-slate-800">My Classes</div>} />
            <Route path="schedule" element={<div className="p-6 text-2xl font-bold text-slate-800">Schedule</div>} />
            <Route path="content-studio" element={<ContentStudio />} />
            <Route path="ai-behavior" element={<AiBehavior />} />
            <Route path="students" element={<StudentList />} />
            <Route path="assignments" element={<div className="p-6 text-2xl font-bold text-slate-800">Assignments</div>} />
            <Route path="assessments" element={<div className="p-6 text-2xl font-bold text-slate-800">Assessments</div>} />
            <Route path="subjective-grading" element={<div className="p-6 text-2xl font-bold text-slate-800">Subjective Grading</div>} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="reports" element={<div className="p-6 text-2xl font-bold text-slate-800">Reports</div>} />
            <Route path="settings" element={<div className="p-6 text-2xl font-bold text-slate-800">Trainer Settings</div>} />
          </Route>

          {/* ========================================== */}
          {/* 🏛️ COLLEGE / INSTITUTION ADMIN ROUTES */}
          {/* ========================================== */}
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/students" element={<AdminDashboard />} />
          <Route path="/admin/batches" element={<AdminDashboard />} />
          <Route path="/admin/settings" element={<AdminDashboard />} />
          <Route path="/admin/*" element={<Navigate to="/admin/dashboard" replace />} />

          {/* ========================================== */}
          {/* 🛡️ PRIVATE SUPER ADMIN COMMAND CENTER */}
          {/* ========================================== */}
          <Route path={`${SUPER_ADMIN_ROUTE}/*`} element={<SuperAdminGate />} />
          <Route path="/super-admin/*" element={<Navigate to="/" replace />} />
          
          {/* 404 Fallback */}
          <Route path="*" element={<div className="flex items-center justify-center h-screen text-2xl font-bold text-slate-500">404 - Page Not Found</div>} />
          
        </Routes>
        <Analytics />
        <SpeedInsights />
      </div>
    </Router>
  );
}