export default function Card({ className = '', children, ...rest }) {
  return (
    <div className={`rounded-2xl border border-line bg-panel ${className}`} {...rest}>
      {children}
    </div>
  );
}
