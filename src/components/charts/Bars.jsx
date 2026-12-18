import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { HEX, toneFor } from '../ui/tokens.js';

/**
 * Topic / skill score bars.
 * data: [{ name, value, required? }]
 */
export default function Bars({ data, height = 200, tone }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 14, right: 6, left: -22, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 4" stroke="#FFFFFF" strokeOpacity={0.07} vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: '#8D9AC0', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            interval={0}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: '#8D9AC0', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(255,255,255,0.04)' }}
            contentStyle={{
              background: '#131A33',
              border: '1px solid #20294A',
              borderRadius: 12,
              fontSize: 12,
              color: '#E6EAF5',
            }}
            formatter={(v) => [v + '%', 'score']}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={52}>
            {data.map((d, i) => (
              <Cell key={i} fill={HEX[tone || toneFor(d.value, d.required)]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
