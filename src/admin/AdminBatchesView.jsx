import React from "react";
import { UploadCloud } from "lucide-react";

export default function AdminBatchesView({
  collegeDisplayName,
  batchSummary,
  onSelectBatch,
  onOpenUpload,
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            {collegeDisplayName} — Courses &amp; Academic Batches
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any batch card to filter and manage its enrolled students
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenUpload}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
        >
          <UploadCloud className="h-4 w-4" />
          Onboard New Batch
        </button>
      </div>

      {batchSummary.length === 0 ? (
        <p className="text-xs text-slate-400 py-10 text-center">
          No batches found yet. Click <strong>Onboard New Batch</strong> to upload students.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {batchSummary.map((b) => {
            const pct = b.total > 0 ? Math.round((b.active / b.total) * 100) : 0;
            return (
              <div
                key={b.key}
                onClick={() => onSelectBatch(b.key)}
                className="p-5 rounded-2xl border border-slate-200 bg-[#F8FAFC] hover:border-blue-400 hover:bg-white cursor-pointer transition space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#1D4ED8] text-xs font-extrabold">
                    {b.course}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-700">{pct}% Active</span>
                </div>
                <div>
                  <p className="text-sm font-extrabold text-slate-900">
                    Academic Batch {b.batch}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{collegeDisplayName}</p>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-[#1D4ED8] rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-xs font-bold text-blue-600 pt-1">
                  {b.active} / {b.total} Students Active →
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}