import { BarChart3 } from 'lucide-react';
import StatCard from './StatCard';
import GlucoseBadge from './GlucoseBadge';
import { formatDate, slotLabel } from '../utils/helpers';

function rangeText(from, to) {
  return from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`;
}

export default function ReportCard({ title, report, loading, error }) {
  return (
    <section className="rounded-2xl bg-white p-6 shadow">
      <div className="mb-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        {report && <p className="text-sm text-slate-500">{rangeText(report.from, report.to)}</p>}
      </div>

      {loading && <p className="py-6 text-center text-sm text-slate-500">Loading report...</p>}
      {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

      {!loading && !error && report && report.count === 0 && (
        <div className="py-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
            <BarChart3 className="h-6 w-6 text-slate-400" />
          </div>
          <p className="font-medium text-slate-700">No readings for this period</p>
          <p className="mt-1 text-sm text-slate-500">Add readings and your report will appear here.</p>
        </div>
      )}

      {!loading && !error && report && report.count > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Highest" value={report.highest} unit="mg/dl" accent="text-red-600" />
            <StatCard label="Lowest" value={report.lowest} unit="mg/dl" accent="text-amber-600" />
            <StatCard label="Average" value={report.average} unit="mg/dl" accent="text-teal-700" />
            <StatCard label="Readings" value={report.count} />
          </div>

          {report.readings && (
            <ul className="mt-4 divide-y divide-slate-100 text-sm">
              {report.readings.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2.5">
                  <span className="text-slate-600">{slotLabel(r.slot)}</span>
                  <span className="flex items-center gap-3">
                    <span className="font-semibold">{r.value} mg/dl</span>
                    <GlucoseBadge value={r.value} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}