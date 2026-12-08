import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Menu,
  X,
  Search,
  Sun,
  Moon,
  LogOut,
  Shield,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { SIDEBAR_SECTIONS } from "./navigation";
import { clearSuperAdminSession, saFetch } from "./saApi";
import SuperAdminLogin from "./SuperAdminLogin";
import CommandCenterView from "./CommandCenterView";
import { UsersDirectoryView, AuditLogsView } from "./UsersAndLogsView";
import Logo from "../assets/logo.png";
export default function SuperAdminApp() {
  const [authState, setAuthState] = useState("checking"); // "checking" | "guest" | "authenticated"
  const [adminUser, setAdminUser] = useState(null);
  const [activeModule, setActiveModule] = useState("command-center");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dark, setDark] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");

  const [overviewData, setOverviewData] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState("");

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError("");
    try {
      const res = await saFetch("/overview");
      setOverviewData(res);
    } catch (err) {
      const msg = err?.message || "";
      if (
        err?.status === 401 ||
        err?.status === 403 ||
        msg.includes("(401)") ||
        msg.includes("(403)") ||
        msg.toLowerCase().includes("authentication required")
      ) {
        clearSuperAdminSession();
        setAdminUser(null);
        setAuthState("guest");
      } else {
        setOverviewError(msg || "Failed to load Command Center overview.");
      }
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const hasToken = Boolean(sessionStorage.getItem("dm_sa_token"));
    if (!hasToken) {
      setAdminUser(null);
      setAuthState("guest");
      return;
    }

    saFetch("/auth/me")
      .then((res) => {
        if (!isMounted) return;
        if (res?.user?.role === "super_admin") {
          setAdminUser(res.user);
          setAuthState("authenticated");
          loadOverview();
        } else {
          clearSuperAdminSession();
          setAdminUser(null);
          setAuthState("guest");
        }
      })
      .catch(() => {
        if (!isMounted) return;
        clearSuperAdminSession();
        setAdminUser(null);
        setAuthState("guest");
      });

    return () => {
      isMounted = false;
    };
  }, [loadOverview]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const allModules = useMemo(
    () =>
      SIDEBAR_SECTIONS.flatMap((sec) =>
        sec.items.map((item) => ({ ...item, section: sec.title }))
      ),
    []
  );

  const filteredModules = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    if (!q) return allModules;
    return allModules.filter(
      (m) =>
        m.label.toLowerCase().includes(q) || m.section.toLowerCase().includes(q)
    );
  }, [allModules, paletteQuery]);

  const handleLogout = async () => {
    try {
      await saFetch("/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on logout
    } finally {
      clearSuperAdminSession();
      setAdminUser(null);
      setOverviewData(null);
      setAuthState("guest");
    }
  };

  if (authState === "checking") {
    return (
      <div className="min-h-screen bg-[#080C18] text-slate-300 flex items-center justify-center text-sm">
        Verifying SUPER_ADMIN session...
      </div>
    );
  }

  if (authState !== "authenticated" || !adminUser || adminUser.role !== "super_admin") {
    return (
      <SuperAdminLogin
        onAuthenticated={(user) => {
          if (user?.role === "super_admin") {
            setAdminUser(user);
            setAuthState("authenticated");
            loadOverview();
          }
        }}
      />
    );
  }

  const currentMeta = allModules.find((m) => m.id === activeModule);

  const isUsersOrAdminsModule =
    activeModule === "users" ||
    activeModule === "all-users" ||
    activeModule === "user-management" ||
    activeModule === "admins-roles" ||
    activeModule === "admins" ||
    activeModule === "roles" ||
    currentMeta?.section === "USER & ACCESS";

  const isAuditLogsModule =
    activeModule === "audit-logs" ||
    activeModule === "security-logs" ||
    activeModule === "activity-logs";

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="h-14 px-4 flex items-center justify-between border-b border-slate-800/80">
        <div className="flex items-center gap-2.5 overflow-hidden">
        
            <img src={Logo} alt="DocuMind Logo" className="h-12 w-10" />
          
          {!sidebarCollapsed && (
            <div className="truncate">
              <p className="text-sm font-semibold text-white leading-none">DocuMind</p>
              <p className="text-[10px] text-indigo-400 font-medium mt-1">SUPER ADMIN PANNEL</p>
            </div>
          )}
        </div>
        <button
          onClick={() => setSidebarCollapsed((c) => !c)}
          className="hidden lg:inline-flex p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
          title="Toggle Sidebar"
        >
          {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        {SIDEBAR_SECTIONS.map((sec) => (
          <div key={sec.title}>
            {!sidebarCollapsed && (
              <p className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-wider text-slate-500">
                {sec.title}
              </p>
            )}
            <div className="space-y-0.5">
              {sec.items.map((item) => {
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveModule(item.id);
                      setMobileMenuOpen(false);
                    }}
                    title={item.label}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition ${
                      active
                        ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                        : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
                    }`}
                  >
                    <span className="truncate">{sidebarCollapsed ? item.label.slice(0, 2).toUpperCase() : item.label}</span>
                    {!sidebarCollapsed && item.phase > 1 && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-500">
                        P{item.phase}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className={`min-h-screen flex ${dark ? "bg-[#080C18] text-slate-100" : "bg-slate-100 text-slate-900"}`}>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 bg-[#0B1020] border-r border-slate-800/90 transition-all duration-200 ${
          sidebarCollapsed ? "w-16" : "w-64"
        }`}
      >
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-[#0B1020] border-r border-slate-800 h-full">
            {renderSidebarContent()}
          </div>
          <div className="flex-1 bg-black/60" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header
          className={`h-14 px-4 border-b flex items-center justify-between gap-3 ${
            dark ? "bg-[#0B1020]/90 border-slate-800/90" : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-slate-700 text-slate-300"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <button
              onClick={() => setPaletteOpen(true)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs w-52 sm:w-72 justify-between ${
                dark
                  ? "bg-[#080C18] border-slate-800 text-slate-400 hover:border-slate-700"
                  : "bg-slate-50 border-slate-200 text-slate-500"
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5" />
                Search modules & actions...
              </span>
              <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setDark((d) => !d)}
              className="p-2 rounded-lg border border-slate-700/70 text-slate-400 hover:text-white"
              title="Toggle Theme"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="hidden sm:block text-right text-xs">
              <p className="font-medium leading-none">{adminUser?.name}</p>
              <p className="text-[11px] text-indigo-400 mt-0.5">{adminUser?.email}</p>
            </div>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs font-medium"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {activeModule === "command-center" ? (
            <CommandCenterView
              data={overviewData}
              loading={overviewLoading}
              error={overviewError}
              onRefresh={loadOverview}
              onNavigateModule={setActiveModule}
              dark={dark}
            />
          ) : isUsersOrAdminsModule ? (
            <UsersDirectoryView dark={dark} />
          ) : isAuditLogsModule ? (
            <AuditLogsView dark={dark} />
          ) : (
            <div
              className={`rounded-xl border p-6 ${
                dark ? "bg-[#0E1426] border-slate-800" : "bg-white border-slate-200"
              }`}
            >
              <p className="text-xs uppercase tracking-wider text-indigo-400 font-semibold">
                {currentMeta?.section} · Scheduled for Phase {currentMeta?.phase}
              </p>
              <h2 className="text-lg font-semibold mt-1">{currentMeta?.label}</h2>
              <p className="text-xs text-slate-400 mt-2 max-w-xl">
                This module shell is wired into the Super Admin RBAC layout and will be connected to live backend endpoints in Phase {currentMeta?.phase}.
              </p>
              <button
                onClick={() => setActiveModule("command-center")}
                className="mt-4 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium"
              >
                Return to Command Center
              </button>
            </div>
          )}
        </main>
      </div>

      {/* Global Command Palette Modal */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-start justify-center pt-20 p-4"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-slate-700 bg-[#0E1426] text-slate-100 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3 border-b border-slate-800 flex items-center gap-2">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                autoFocus
                type="text"
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                placeholder="Jump to any Super Admin module..."
                className="w-full bg-transparent text-sm text-white focus:outline-none"
              />
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/60">
              {filteredModules.map((mod) => (
                <button
                  key={mod.id}
                  onClick={() => {
                    setActiveModule(mod.id);
                    setPaletteOpen(false);
                    setPaletteQuery("");
                  }}
                  className="w-full px-4 py-2.5 flex items-center justify-between text-left text-xs hover:bg-indigo-600/20"
                >
                  <span className="font-medium text-slate-100">{mod.label}</span>
                  <span className="text-slate-400">{mod.section}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}