import {
  Area, AreaChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';

/**
 * Assessment history over attempts.
 * points: [{ label, value }]
 */
export default function Trend({ points, height = 200 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <AreaChart data={points} margin={{ top: 18, right: 12, left: -22, bottom: 0 }}>
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366F1" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#6366F1" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 4" stroke="#FFFFFF" strokeOpacity={0.07} vertical={false} />
          <XAxis dataKey="label" tick={{ fill: '#8D9AC0', fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fill: '#8D9AC0', fontSize: 10 }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{
              background: '#131A33',
              border: '1px solid #20294A',
              borderRadius: 12,
              fontSize: 12,
              color: '#E6EAF5',
            }}
            formatter={(v) => [v + '%', 'overall']}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke="#818CF8"
            strokeWidth={2.5}
            fill="url(#trendFill)"
            dot={{ r: 4.5, fill: '#070B18', stroke: '#818CF8', strokeWidth: 2.5 }}
            activeDot={{ r: 6 }}
          >
            <LabelList dataKey="value" position="top" fill="#E6EAF5" fontSize={11} formatter={(v) => v + '%'} />
          </Area>
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
