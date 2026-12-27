import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { DailySpendPoint, Language } from '../lib/types';
import { formatIDR } from '../lib/store';

interface SpendChartProps {
  data: DailySpendPoint[];
  language: Language;
  gradientId?: string;
  height?: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: DailySpendPoint }>;
  language: Language;
}

function CustomTooltip({ active, payload, language }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-[#E2E4EC] bg-white px-3.5 py-2.5 shadow-[0_12px_28px_-8px_rgba(6,71,52,0.22)]">
      <p className="text-[11px] font-medium text-[#52605A]">{item.label}</p>
      <p className="mt-1 font-mono text-sm font-semibold text-[#064734] tabular-nums">
        {formatIDR(item.spend)}
      </p>
      <p className="mt-0.5 text-[11px] text-[#52605A] tabular-nums">
        {item.requests.toLocaleString(language === 'id' ? 'id-ID' : 'en-US')}{' '}
        {language === 'id' ? 'permintaan' : 'requests'}
      </p>
    </div>
  );
}

export function SpendChart({
  data,
  language,
  gradientId = 'cerraSpendGradient',
  height = 280,
}: SpendChartProps) {
  const glowFilterId = `${gradientId}-glow`;

  return (
    <div
      className="outline-none focus:outline-none [&_*:focus]:outline-none [&_*:focus-visible]:outline-none"
      style={{ width: '100%', height, outline: 'none' }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          accessibilityLayer={false}
          margin={{ top: 14, right: 10, left: -6, bottom: 2 }}
          style={{ outline: 'none' }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#064734" stopOpacity={0.34} />
              <stop offset="55%" stopColor="#0D7A58" stopOpacity={0.14} />
              <stop offset="100%" stopColor="#064734" stopOpacity={0.01} />
            </linearGradient>
            <filter id={glowFilterId} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#064734" floodOpacity="0.22" />
            </filter>
          </defs>
          <CartesianGrid strokeDasharray="3 4" stroke="#E8EAEF" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#52605A' }}
            axisLine={false}
            tickLine={false}
            minTickGap={26}
            dy={8}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#52605A' }}
            axisLine={false}
            tickLine={false}
            width={58}
            domain={[0, (dataMax: number) => (dataMax > 0 ? Math.ceil(dataMax * 1.18) : 10000)]}
            tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`)}
          />
          <Tooltip
            content={<CustomTooltip language={language} />}
            cursor={{
              stroke: '#064734',
              strokeWidth: 1,
              strokeDasharray: '4 4',
              strokeOpacity: 0.35,
            }}
          />
          <Area
            type="monotone"
            dataKey="spend"
            stroke="#064734"
            strokeWidth={2.5}
            strokeLinecap="round"
            fill={`url(#${gradientId})`}
            filter={`url(#${glowFilterId})`}
            isAnimationActive={true}
            animationDuration={950}
            animationEasing="ease-out"
            dot={false}
            activeDot={{
              r: 6,
              fill: '#064734',
              stroke: '#E6F0EC',
              strokeWidth: 4,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
