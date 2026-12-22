'use client';

import { useId, useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';
import {
  formatChartAxisTick,
  formatChartTooltipDate,
} from '@/src/admin/components/formater';
import { Button } from '@/src/admin/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/src/admin/components/ui/card';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/src/admin/components/ui/chart';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/admin/components/ui/select';
import { Delta, DeltaIcon, DeltaValue } from '@/src/admin/components/delta';
import { revenueChartDemo } from '@/src/admin/components/revenue-chart-data';
import { useAdmin } from '@/src/admin/context/AdminContext';
import { useLanguage } from '@/src/context/LanguageContext';
import { ArrowRightIcon } from 'lucide-react';

type PeriodDays = 7 | 14 | 30 | 60 | 90;

const xAxisIntervalByPeriod: Record<PeriodDays, number> = {
  7: 0,
  14: 1,
  30: 3,
  60: 4,
  90: 6,
};

type RevenueRow = {
  date: string;
  revenue: number;
};

const chartConfig = {
  revenue: {
    label: 'Revenue (FCFA)',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

export function RevenueChart() {
  const { setActivePath } = useAdmin();
  const { lang } = useLanguage();
  const isFr = lang === 'fr';
  const dateLocale = isFr ? 'fr-FR' : 'en-US';
  const localizedChartConfig = useMemo<ChartConfig>(
    () => ({
      revenue: {
        label: isFr ? 'Revenus (FCFA)' : 'Revenue (FCFA)',
        color: 'var(--chart-1)',
      },
    }),
    [isFr]
  );
  const chartUid = useId().replace(/:/g, '');
  const idAreaGradient = `revenue-area-grad-${chartUid}`;
  const [periodDays, setPeriodDays] = useState<PeriodDays>(60);

  // Convert demo baseline to realistic Douala FCFA daily studio revenue
  const chartRows = useMemo(
    () =>
      revenueChartDemo.slice(-periodDays).map((row) => ({
        date: row.date,
        revenue: Math.round(row.revenue * 18),
      })),
    [periodDays]
  );

  const growthPct = useMemo(() => {
    const first = chartRows[0]?.revenue ?? 0;
    const last = chartRows.at(-1)?.revenue ?? first;
    if (!first) return 0;
    return ((last - first) / first) * 100;
  }, [chartRows]);

  const xAxisMinTickGap =
    periodDays <= 7
      ? undefined
      : Math.max(8, Math.min(52, Math.floor(periodDays / 2)));

  return (
    <Card className="md:col-span-2 lg:col-span-4">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-balance">
          {isFr ? 'Revenus Studio & Boutique (FCFA)' : 'Studio & Store Revenue (FCFA)'}
        </CardTitle>
        <Select
          onValueChange={(v) => {
            setPeriodDays(Number(v) as PeriodDays);
          }}
          value={String(periodDays)}
        >
          <SelectTrigger
            aria-label={isFr ? 'Période des revenus' : 'Revenue time range'}
            className="w-full min-w-36 sm:w-fit"
            size="sm"
          >
            <SelectValue placeholder={isFr ? 'Période' : 'Range'}>
              {isFr ? `${periodDays} derniers jours` : `Last ${periodDays} days`}
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="end">
            <SelectItem value="7">{isFr ? '7 derniers jours' : 'Last 7 days'}</SelectItem>
            <SelectItem value="14">{isFr ? '14 derniers jours' : 'Last 14 days'}</SelectItem>
            <SelectItem value="30">{isFr ? '30 derniers jours' : 'Last 30 days'}</SelectItem>
            <SelectItem value="60">{isFr ? '60 derniers jours' : 'Last 60 days'}</SelectItem>
            <SelectItem value="90">{isFr ? '90 derniers jours' : 'Last 90 days'}</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        <ChartContainer
          className="aspect-auto h-60 w-full p-0"
          config={localizedChartConfig}
        >
          <AreaChart
            accessibilityLayer
            data={[...chartRows]}
            margin={{ left: 24, right: 8, top: 8, bottom: 0 }}
          >
            <defs>
              <linearGradient id={idAreaGradient} x1="0" x2="0" y1="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--color-revenue)"
                  stopOpacity={0.22}
                />
                <stop
                  offset="100%"
                  stopColor="var(--color-revenue)"
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid horizontal={false} strokeDasharray="2 2" />
            <XAxis
              axisLine={false}
              dataKey="date"
              interval={xAxisIntervalByPeriod[periodDays]}
              minTickGap={xAxisMinTickGap}
              tickFormatter={(value) =>
                formatChartAxisTick(String(value), periodDays, dateLocale)
              }
              tickLine={false}
              tickMargin={8}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  className="min-w-40"
                  indicator="line"
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload as RevenueRow | undefined;
                    if (!row?.date) return '';
                    return formatChartTooltipDate(row.date, 'short', dateLocale);
                  }}
                />
              }
            />
            <Area
              animationDuration={300}
              dataKey="revenue"
              dot={false}
              fill={`url(#${idAreaGradient})`}
              stroke="var(--color-revenue)"
              strokeWidth={2}
              type="monotone"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
      <CardFooter className="flex items-center justify-between">
        <div className="flex items-center gap-1 text-muted-foreground text-xs">
          <Delta value={growthPct}>
            <DeltaIcon />
            <DeltaValue />
          </Delta>
          <p className="inline-flex text-pretty">
            {isFr
              ? `vs 1er jour sur les ${periodDays} derniers jours.`
              : `vs first day in last ${periodDays} days.`}
          </p>
        </div>
        <Button
          className="text-muted-foreground"
          size="xs"
          variant="ghost"
          onClick={() => setActivePath('#/orders/all')}
        >
          {isFr ? 'Voir les commandes' : 'View orders'}
          <ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
        </Button>
      </CardFooter>
    </Card>
  );
}
