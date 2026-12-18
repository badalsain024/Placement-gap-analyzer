import { HEX, toneFor } from '../ui/tokens.js';

/** Skill bar with an optional required-level marker. */
export default function Meter({ name, value, required, note, tone }) {
  const t = tone || toneFor(value, required);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13.5px] font-semibold">{name}</span>
        <span className="font-mono text-[13px]" style={{ color: value === null ? '#8D9AC0' : HEX[t] }}>
          {value === null ? 'not assessed' : value + '%'}
        </span>
      </div>
      <div className="relative mt-2 h-2.5 overflow-hidden rounded-full bg-[#161E3A]">
        <div className="growx h-full rounded-full" style={{ width: (value || 0) + '%', background: HEX[t] }} />
        {required !== undefined && (
          <div
            className="absolute top-0 h-full w-[2px] bg-white/60"
            style={{ left: required + '%' }}
            title={'Required ' + required + '%'}
          />
        )}
      </div>
      {(note || required !== undefined) && (
        <div className="mt-1.5 flex justify-between text-[11px] text-muted">
          <span>{note}</span>
          {required !== undefined && <span>target {required}%</span>}
        </div>
      )}
    </div>
  );
}
