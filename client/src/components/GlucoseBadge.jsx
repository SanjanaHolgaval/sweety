import { glucoseStatus } from '../utils/helpers';

export default function GlucoseBadge({ value }) {
  const { label, style } = glucoseStatus(value);
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      {label}
    </span>
  );
}