import Icon from './Icon.jsx';

export const inputCls =
  'w-full rounded-xl border border-line bg-panel2 px-3.5 py-2.5 text-[14px] text-ink placeholder:text-muted/50 focus:border-brand outline-none transition-colors';

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted/70">{hint}</span>}
    </label>
  );
}

export function Input(props) {
  return <input {...props} className={inputCls} />;
}

export function Select({ children, ...props }) {
  return (
    <div className="relative">
      <select {...props} className={inputCls + ' appearance-none pr-9'}>
        {children}
      </select>
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted">
        <Icon name="chevdown" size={16} />
      </span>
    </div>
  );
}
