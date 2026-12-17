import { useEffect, useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceArea,
} from 'recharts';
import api from '../api/client';
import { SLOTS, formatDate } from '../utils/helpers';

const COLORS = {
  MORNING: '#0d9488',
  AFTER_BREAKFAST: '#f59e0b',
  AFTER_LUNCH: '#6366f1',
  AFTER_DINNER: '#ef4444',
};

// Turn [{date, slot, value}] into [{date, MORNING: 105, AFTER_LUNCH: 140}, ...]
function pivot(readings) {
  const byDate = {};
  for (const r of readings) {
    byDate[r.date] ??= { date: r.date };
    byDate[r.date][r.slot] = r.value;
  }
  return Object.values(byDate);
}

export default function MonthChart({ date }) {
  const [data, setData] = useState([]);
  const [range, setRange] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setError('');
    api
      .get('/reports/month-series', { params: { date } })
      .then((res) => {
        if (cancelled) return;
        setData(pivot(res.data.readings));
        setRange({ from: res.data.from, to: res.data.to });
      })
      .catch(() => !cancelled && setError('Could not load the chart.'));
    return () => {
      cancelled = true;
    };
  }, [date]);

  return (
    <section className="rounded-2xl bg-white p-6 shadow">
      <h2 className="text-lg font-semibold">Readings this month</h2>
      {range && (
        <p className="mb-4 text-sm text-slate-500">
          {formatDate(range.from)} – {formatDate(range.to)}
        </p>
      )}

      {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

      {!error && data.length === 0 && (
        <p className="py-10 text-center text-sm text-slate-500">
          No readings this month yet, so there is nothing to chart.
        </p>
      )}

      {!error && data.length > 0 && (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <ReferenceArea y1={70} y2={180} fill="#22c55e" fillOpacity={0.07} />
              <XAxis dataKey="date" tickFormatter={(d) => d.slice(8)} fontSize={12} />
              <YAxis fontSize={12} domain={[40, (max) => Math.max(200, Math.ceil(max / 20) * 20)]} />
              <Tooltip labelFormatter={formatDate} formatter={(v) => `${v} mg/dl`} />
              <Legend />
              {SLOTS.map((s) => (
                <Line key={s.value} type="monotone" dataKey={s.value} name={s.label}
                  stroke={COLORS[s.value]} strokeWidth={2} dot={{ r: 4}} activeDot={{ r: 6 }}
              /> ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <p className="mt-2 text-xs text-slate-400">
        The green band marks the indicative normal range (70–180 mg/dl).
      </p>
    </section>
  );
}