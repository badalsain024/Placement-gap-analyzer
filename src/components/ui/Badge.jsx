const TONES = {
  muted: 'bg-white/5 text-muted border-line',
  brand: 'bg-brand/15 text-indigo-300 border-brand/30',
  teal: 'bg-teal/15 text-teal border-teal/30',
  amber: 'bg-amber2/15 text-amber2 border-amber2/30',
  rose: 'bg-rose2/15 text-rose2 border-rose2/30',
  green: 'bg-green2/15 text-green2 border-green2/30',
};

export default function Badge({ children, tone = 'muted', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
