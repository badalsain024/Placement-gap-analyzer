export default function SectionTitle({ title, sub, right }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-[22px] font-bold tracking-tight">{title}</h2>
        {sub && <p className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-muted">{sub}</p>}
      </div>
      {right}
    </div>
  );
}
