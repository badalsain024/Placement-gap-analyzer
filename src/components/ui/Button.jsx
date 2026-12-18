const SIZES = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-6 py-3 text-[15px]',
};

const VARIANTS = {
  primary: 'bg-brand text-white hover:bg-indigo-500 shadow-[0_8px_24px_-12px_rgba(99,102,241,.9)]',
  ghost: 'text-ink/80 hover:text-ink hover:bg-white/5 border border-line',
  quiet: 'text-muted hover:text-ink hover:bg-white/5',
  danger: 'bg-rose2/15 text-rose2 hover:bg-rose2/25 border border-rose2/30',
  teal: 'bg-teal/15 text-teal border border-teal/30 hover:bg-teal/25',
};

export default function Button({ children, variant = 'primary', size = 'md', className = '', ...rest }) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed';
  return (
    <button className={`${base} ${SIZES[size]} ${VARIANTS[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}
