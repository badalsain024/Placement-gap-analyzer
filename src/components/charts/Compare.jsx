import { HEX } from '../ui/tokens.js';

/**
 * Before / after bars per skill.
 * rows: [{ name, before, after }]
 */
export default function Compare({ rows }) {
  return (
    <div className="space-y-4">
      {rows.map((r) => {
        const delta = r.after - r.before;
        return (
          <div key={r.name}>
            <div className="flex items-baseline justify-between text-[13px]">
              <span className="font-semibold">{r.name}</span>
              <span className="font-mono text-muted">
                {r.before}% <span className="text-muted/50">→</span> <span className="text-ink">{r.after}%</span>{' '}
                <span className={delta > 0 ? 'text-green2' : delta < 0 ? 'text-rose2' : 'text-muted'}>
                  {delta > 0 ? '+' : ''}
                  {delta}
                </span>
              </span>
            </div>
            <div className="mt-2 space-y-1.5">
              <div className="h-2 rounded-full bg-[#161E3A]">
                <div className="growx h-full rounded-full bg-[#3B4472]" style={{ width: r.before + '%' }} />
              </div>
              <div className="h-2 rounded-full bg-[#161E3A]">
                <div className="growx h-full rounded-full" style={{ width: r.after + '%', background: HEX.teal }} />
              </div>
            </div>
          </div>
        );
      })}
      <div className="flex gap-4 pt-1 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          <i className="h-2 w-4 rounded-full bg-[#3B4472]" />
          first attempt
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-2 w-4 rounded-full" style={{ background: HEX.teal }} />
          latest attempt
        </span>
      </div>
    </div>
  );
}
