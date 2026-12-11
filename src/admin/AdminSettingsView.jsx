import React from "react";

export default function AdminSettingsView({
  collegeInfo,
  collegeDisplayName,
  adminFullName,
  adminEmail,
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs max-w-2xl space-y-4 text-xs">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Institution Profile &amp; Governance Settings
          </h2>
          <p className="text-slate-500 mt-0.5">
            Verified tenant configuration for {collegeDisplayName}
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold">
          Active Tenant
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <p className="text-[11px] text-slate-500">Institution Name</p>
          <p className="text-sm font-extrabold text-slate-900 mt-0.5">{collegeDisplayName}</p>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <p className="text-[11px] text-slate-500">Tenant ID</p>
          <p className="text-sm font-mono font-bold text-slate-900 mt-0.5">
            #{collegeInfo.id || 1}
          </p>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <p className="text-[11px] text-slate-500">Assigned Admin Name</p>
          <p className="text-sm font-extrabold text-slate-900 mt-0.5">{adminFullName}</p>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <p className="text-[11px] text-slate-500">Admin Login Email</p>
          <p className="text-sm font-semibold text-slate-800 mt-0.5 truncate">{adminEmail}</p>
        </div>
      </div>
    </div>
  );
}