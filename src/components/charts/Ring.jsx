import { useEffect, useState } from 'react';
import { HEX } from '../ui/tokens.js';

/** Animated progress ring used for overall score, role match and task completion. */
export default function Ring({ value, size = 132, stroke = 11, label, tone = 'brand' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value || 0));
  const [anim, setAnim] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setAnim(pct), 60);
    return () => clearTimeout(t);
  }, [pct]);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#1B2340" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={HEX[tone]}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * anim) / 100}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.7,.3,1)' }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="font-mono text-[26px] font-semibold leading-none">
          {Math.round(pct)}
          <span className="text-[15px] text-muted">%</span>
        </div>
        {label && <div className="mt-1 text-[11px] font-medium text-muted">{label}</div>}
      </div>
    </div>
  );
}
