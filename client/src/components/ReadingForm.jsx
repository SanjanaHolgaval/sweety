import { useEffect, useState } from 'react';
import { Plus, Save, X } from 'lucide-react';
import api from '../api/client';
import FormField from './FormField';
import { SLOTS, todayLocal } from '../utils/helpers';

const emptyForm = () => ({ date: todayLocal(), slot: '', value: '' });

export default function ReadingForm({ editing, onSaved, onCancel }) {
  const [form, setForm] = useState(emptyForm());
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Fill the form when the user clicks "edit", reset it when they cancel
  useEffect(() => {
    setErrors({});
    setMessage('');
    setForm(
      editing
        ? { date: editing.date, slot: editing.slot, value: String(editing.value) }
        : emptyForm()
    );
  }, [editing]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setMessage('');
    setSubmitting(true);
    try {
      if (editing) {
        await api.put(`/readings/${editing.id}`, form);
      } else {
        await api.post('/readings', form);
      }
      onSaved(editing ? 'Reading updated.' : 'Reading added.');
      if (!editing) setForm({ ...emptyForm(), date: form.date });
    } catch (err) {
      setErrors(err.response?.data?.errors || {});
      setMessage(err.response?.data?.message || 'Cannot reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {message && (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{message}</div>
      )}

      <FormField label="Date" type="date" name="date" value={form.date}
        max={todayLocal()} onChange={handleChange} error={errors.date} />

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Time slot</label>
        <select name="slot" value={form.slot} onChange={handleChange}
          className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500 ${
            errors.slot ? 'border-red-400' : 'border-slate-300'
          }`}>
          <option value="">Choose a slot</option>
          {SLOTS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        {errors.slot && <p className="mt-1 text-sm text-red-600">{errors.slot}</p>}
      </div>

      <FormField label="Glucose value (mg/dl)" type="text" inputMode="numeric"
        name="value" value={form.value} onChange={handleChange}
        error={errors.value} placeholder="e.g. 110" />

      <div className="flex gap-2">
        <button type="submit" disabled={submitting}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60">
          {editing ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {submitting ? 'Saving...' : editing ? 'Save changes' : 'Add reading'}
        </button>
        {editing && (
          <button type="button" onClick={onCancel}
            className="flex items-center gap-1 rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50">
            <X className="h-4 w-4" /> Cancel
          </button>
        )}
      </div>
    </form>
  );
}