import React from "react";
import {
  Layers,
  Clock,
  ArrowUpRight,
  Sparkles,
  UploadCloud,
  FileSpreadsheet,
  RefreshCw,
} from "lucide-react";

function getInitials(name) {
  if (!name) return "ST";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function AdminOverviewView({
  collegeDisplayName,
  adminFullName,
  stats,
  batchSummary,
  recentStudents,
  loading,
  onSelectBatch,
  onSelectStudent,
  onNavigateTab,
  onOpenUpload,
  onExportCsv,
  onRefresh,
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left 4 Cols: Course & Batch Distribution */}
      <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between space-y-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="h-4 w-4 text-blue-600" />
              Batch Enrollment Health
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab("batches")}
              className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          {batchSummary.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              No batches onboarded yet.
            </p>
          ) : (
            <div className="space-y-3.5">
              {batchSummary.map((b) => {
                const pct = b.total > 0 ? Math.round((b.active / b.total) * 100) : 0;
                return (
                  <div
                    key={b.key}
                    onClick={() => onSelectBatch(b.key)}
                    className="p-3.5 rounded-xl border border-slate-100 bg-[#F8FAFC] hover:border-blue-300 cursor-pointer transition space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-extrabold text-slate-900">
                        {b.course} · Batch {b.batch}
                      </p>
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        {pct}% Active
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-[#1D4ED8] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {b.active} of {b.total} students active
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100 text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-500">Institution</span>
            <span className="font-bold text-slate-900">{collegeDisplayName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Admin Controller</span>
            <span className="font-semibold text-slate-800">{adminFullName}</span>
          </div>
        </div>
      </div>

      {/* Center 5 Cols: Recent Enrolled Students Preview */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between space-y-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-600" />
              Recent Enrolled Students
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab("students")}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
            >
              Open Directory ({stats.total})
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentStudents.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              No students enrolled yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentStudents.map((st) => (
                <div
                  key={st.id}
                  onClick={() => onSelectStudent(st.id)}
                  className="py-2.5 flex items-center justify-between gap-2.5 hover:bg-slate-50 px-2 rounded-xl cursor-pointer transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-8 w-8 rounded-lg bg-blue-50 text-[#1D4ED8] font-bold text-[11px] flex items-center justify-center shrink-0">
                      {getInitials(st.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{st.name}</p>
                      <p className="text-[11px] text-slate-500 font-mono truncate">
                        {st.roll_number || st.email}
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold shrink-0">
                    {st.course_name || "BCA"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab("students")}
          className="w-full py-2.5 rounded-xl bg-[#EFF6FF] hover:bg-blue-100/80 text-[#1D4ED8] text-xs font-bold transition cursor-pointer"
        >
          Inspect All {stats.total} Student Profiles →
        </button>
      </div>

      {/* Right 3 Cols: Admin Control Actions */}
      <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-blue-600" />
          Admin Controls
        </h3>

        <button
          type="button"
          onClick={onOpenUpload}
          className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-left transition cursor-pointer"
        >
          <div className="h-9 w-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <UploadCloud className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">Onboard Students</p>
            <p className="text-[11px] text-slate-500">Excel, Paste or Manual</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onExportCsv}
          className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40 text-left transition cursor-pointer"
        >
          <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">Export Roster CSV</p>
            <p className="text-[11px] text-slate-500">Download full batch</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onRefresh}
          className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-left transition cursor-pointer"
        >
          <div className="h-9 w-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">Sync Database</p>
            <p className="text-[11px] text-slate-500">Refresh Neon &amp; Auth</p>
          </div>
        </button>
      </div>
    </div>
  );
}