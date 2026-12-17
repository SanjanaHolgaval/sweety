import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../api/client';
import Navbar from '../components/Navbar';
import ReadingForm from '../components/ReadingForm';
import ReadingList from '../components/ReadingList';
import { formatDate, slotLabel } from '../utils/helpers';

const PAGE_SIZE = 10;

export default function Dashboard() {
  const [readings, setReadings] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const [listError, setListError] = useState('');

  const loadReadings = useCallback(async () => {
    setLoading(true);
    setListError('');
    try {
      const res = await api.get('/readings', { params: { page, limit: PAGE_SIZE } });
      setReadings(res.data.readings);
      setTotalPages(res.data.totalPages);
      // If the last item of a later page was deleted, step back one page
      if (page > res.data.totalPages) setPage(res.data.totalPages);
    } catch {
      setListError('Could not load your readings. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  function showNotice(text) {
    setNotice(text);
    setTimeout(() => setNotice(''), 3000);
  }

  function handleSaved(text) {
    setEditing(null);
    showNotice(text);
    loadReadings();
  }

  async function handleDelete(reading) {
    const ok = window.confirm(
      `Delete the ${slotLabel(reading.slot)} reading (${reading.value} mg/dl) on ${formatDate(reading.date)}?`
    );
    if (!ok) return;
    try {
      await api.delete(`/readings/${reading.id}`);
      if (editing?.id === reading.id) setEditing(null);
      showNotice('Reading deleted.');
      loadReadings();
    } catch {
      setListError('Could not delete the reading. Please try again.');
    }
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold">My readings</h1>

        {notice && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">
            <CheckCircle2 className="h-4 w-4" /> {notice}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="h-fit rounded-2xl bg-white p-6 shadow lg:col-span-1">
            <h2 className="mb-4 text-lg font-semibold">
              {editing ? 'Edit reading' : 'Add a reading'}
            </h2>
            <ReadingForm editing={editing} onSaved={handleSaved} onCancel={() => setEditing(null)} />
          </section>

          <section className="rounded-2xl bg-white p-6 shadow lg:col-span-2">
            <h2 className="mb-4 text-lg font-semibold">History</h2>
            {listError && (
              <div className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{listError}</div>
            )}
            <ReadingList readings={readings} loading={loading}
              onEdit={setEditing} onDelete={handleDelete} />

            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
                <button onClick={() => setPage(page - 1)} disabled={page === 1}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40">
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                <span className="text-slate-500">Page {page} of {totalPages}</span>
                <button onClick={() => setPage(page + 1)} disabled={page === totalPages}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40">
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}