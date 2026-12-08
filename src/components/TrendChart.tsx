import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, ReferenceLine,
  Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import type { DailySummary } from '../types';

interface Props {
  data:    DailySummary[];
  goal:    number;
  compact?: boolean;
}

interface TooltipPayload {
  value: number;
  payload: { date: string; calories: number };
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div style={{
      background: 'var(--color-surface-3)',
      border: '1px solid var(--color-border)',
      borderRadius: 'var(--radius-md)',
      padding: '8px 12px',
      fontFamily: 'var(--font-data)',
    }}>
      <div style={{ fontSize: 11, color: 'var(--color-text-3)', marginBottom: 2 }}>
        {format(parseISO(d.date), 'EEE MMM d')}
      </div>
      <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text)' }}>
        {d.calories.toLocaleString()} kcal
      </div>
    </div>
  );
}

export default function TrendChart({ data, goal, compact = false }: Props) {
  const hasData = data.some((d) => d.calories > 0);

  const chartData = data.map((d) => ({
    date:     d.date,
    calories: d.calories,
    label:    format(parseISO(d.date), compact ? 'dd' : 'MMM d'),
  }));

  const maxVal = Math.max(...chartData.map((d) => d.calories), goal) * 1.1;

  if (!hasData) {
    return (
      <div style={{
        height: compact ? 80 : 140,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--color-text-3)',
        fontSize: 13,
      }}>
        No data yet
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={compact ? 80 : 140}>
      <AreaChart data={chartData} margin={{ top: 10, right: 4, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="calGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="var(--color-primary)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        {!compact && (
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--color-border)"
            vertical={false}
          />
        )}
        <XAxis
          dataKey="label"
          tick={{ fontSize: 9, fill: 'var(--color-text-3)', fontFamily: 'var(--font-data)' }}
          axisLine={false}
          tickLine={false}
          interval={compact ? 4 : 2}
        />
        {!compact && (
          <YAxis
            domain={[0, maxVal]}
            tick={{ fontSize: 9, fill: 'var(--color-text-3)', fontFamily: 'var(--font-data)' }}
            axisLine={false}
            tickLine={false}
            tickCount={4}
            width={36}
          />
        )}
        <Tooltip
          content={<CustomTooltip />}
          cursor={{ stroke: 'var(--color-primary)', strokeWidth: 1, strokeDasharray: '4 4' }}
        />
        <ReferenceLine
          y={goal}
          stroke="var(--color-primary)"
          strokeDasharray="6 4"
          strokeOpacity={0.4}
          strokeWidth={1}
        />
        <Area
          type="monotone"
          dataKey="calories"
          stroke="var(--color-primary)"
          strokeWidth={2}
          fill="url(#calGradient)"
          dot={false}
          activeDot={{ r: 5, fill: 'var(--color-primary)', stroke: 'var(--color-bg)', strokeWidth: 2 }}
          animationDuration={600}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
