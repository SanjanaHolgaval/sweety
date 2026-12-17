export const SLOTS = [
  { value: 'MORNING', label: 'Morning (fasting)' },
  { value: 'AFTER_BREAKFAST', label: 'After breakfast' },
  { value: 'AFTER_LUNCH', label: 'After lunch' },
  { value: 'AFTER_DINNER', label: 'After dinner' },
];

export function slotLabel(value) {
  return SLOTS.find((s) => s.value === value)?.label ?? value;
}

// Today's date as YYYY-MM-DD in the user's local time
export function todayLocal() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

// "2026-12-15" -> "15 Dec 2026"
export function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Indicative ranges only (see README notes), not medical advice
export function glucoseStatus(value) {
  if (value < 70) return { label: 'Low', style: 'bg-amber-100 text-amber-800' };
  if (value <= 180) return { label: 'Normal', style: 'bg-green-100 text-green-800' };
  return { label: 'High', style: 'bg-red-100 text-red-800' };
}