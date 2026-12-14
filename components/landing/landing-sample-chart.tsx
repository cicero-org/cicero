'use client';

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  chartAxisTick,
  type ChartConfig,
} from '@/components/ui/chart';
import { toPrChartPoint } from '@/lib/player-page-math';

const chartConfig = {
  score: { label: 'PR', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const chartXAxisTick = {
  ...chartAxisTick,
  fontSize: 10,
};

/** Same payload as the player PR chart so the shared tooltip can show box score. */
export type LandingChartPoint = ReturnType<typeof toPrChartPoint>;

export function LandingSampleChart({
  data,
}: {
  data: LandingChartPoint[];
}) {
  if (data.length < 2) {
    return (
      <p className="text-body text-muted-foreground flex h-[180px] items-center justify-center px-4 text-center text-sm">
        Rating history appears as more games land.
      </p>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={180}>
      <ChartContainer config={chartConfig} className="h-full w-full">
        <LineChart
          data={data}
          margin={{ top: 8, left: 4, right: 12, bottom: 4 }}
          accessibilityLayer
        >
          <CartesianGrid
            vertical={false}
            stroke="var(--border)"
            syncWithTicks
          />
          <XAxis
            dataKey="label"
            tick={chartXAxisTick}
            tickMargin={8}
            tickLine={false}
            axisLine={false}
            minTickGap={28}
            padding={{ left: 8, right: 8 }}
          />
          <YAxis
            width={28}
            tick={chartAxisTick}
            tickLine={false}
            axisLine={false}
            tickCount={5}
            domain={['auto', 'auto']}
          />
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideIndicator />}
          />
          <Line
            type="monotone"
            dataKey="score"
            stroke="var(--chart-1)"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 3 }}
          />
        </LineChart>
      </ChartContainer>
    </ResponsiveContainer>
  );
}
