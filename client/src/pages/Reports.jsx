import { useEffect, useState } from 'react';
import api from '../api/client';
import Navbar from '../components/Navbar';
import ReportCard from '../components/ReportCard';
import { todayLocal } from '../utils/helpers';
import MonthChart from '../components/MonthChart';

const REPORTS = [
  { key: 'daily', title: 'Daily report', path: '/reports/daily' },
  { key: 'monthToDate', title: 'Month-to-date', path: '/reports/month-to-date' },
  { key: 'monthly', title: 'Previous month', path: '/reports/monthly' },
];

export default function Reports() {
  const [date, setDate] = useState(todayLocal());
  const [data, setData] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    setLoading(true);

    Promise.allSettled(
      REPORTS.map((r) => api.get(r.path, { params: { date } }))
    ).then((results) => {
      if (cancelled) return;
      const nextData = {};
      const nextErrors = {};
      results.forEach((result, i) => {
        const key = REPORTS[i].key;
        if (result.status === 'fulfilled') {
          nextData[key] = result.value.data.report;
        } else {
          nextErrors[key] =
            result.reason.response?.data?.message || 'Could not load this report.';
        }
      });
      setData(nextData);
      setErrors(nextErrors);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [date]);

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Reports</h1>
            <p className="text-sm text-slate-500">Choose a date to see your summaries.</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Selected date</label>
            <input type="date" value={date} max={todayLocal()}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500" />
          </div>
        </div>

        <div className="space-y-6">
          {REPORTS.map((r) => (
            <ReportCard key={r.key} title={r.title} report={data[r.key]}
              loading={loading} error={errors[r.key]} />
          ))}
                    <MonthChart date={date} />
        </div>
      </main>
    </>
  );
}