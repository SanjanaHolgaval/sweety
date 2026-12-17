import { Pencil, Trash2, Droplet } from 'lucide-react';
import GlucoseBadge from './GlucoseBadge';
import { formatDate, slotLabel } from '../utils/helpers';

export default function ReadingList({ readings, loading, onEdit, onDelete }) {
  if (loading) {
    return <p className="py-10 text-center text-sm text-slate-500">Loading readings...</p>;
  }

  if (readings.length === 0) {
    return (
      <div className="py-10 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
          <Droplet className="h-6 w-6 text-slate-400" />
        </div>
        <p className="font-medium text-slate-700">No readings yet</p>
        <p className="mt-1 text-sm text-slate-500">
          Add your first glucose reading using the form.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <th className="py-2 pr-3 font-semibold">Date</th>
            <th className="py-2 pr-3 font-semibold">Slot</th>
            <th className="py-2 pr-3 font-semibold">Value</th>
            <th className="py-2 pr-3 font-semibold">Status</th>
            <th className="py-2 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {readings.map((r) => (
            <tr key={r.id} className="border-b border-slate-100 last:border-0">
              <td className="py-3 pr-3 whitespace-nowrap">{formatDate(r.date)}</td>
              <td className="py-3 pr-3 whitespace-nowrap">{slotLabel(r.slot)}</td>
              <td className="py-3 pr-3 font-semibold whitespace-nowrap">{r.value} mg/dl</td>
              <td className="py-3 pr-3"><GlucoseBadge value={r.value} /></td>
              <td className="py-3 text-right whitespace-nowrap">
                <button onClick={() => onEdit(r)} aria-label="Edit reading"
                  className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-teal-700">
                  <Pencil className="h-4 w-4" />
                </button>
                <button onClick={() => onDelete(r)} aria-label="Delete reading"
                  className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}