'use client';

import { CartesianGrid, Line, LineChart, XAxis } from 'recharts';
import { Button } from '@/src/admin/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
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
import { Delta, DeltaIcon, DeltaValue } from '@/src/admin/components/delta';
import { useAdmin } from '@/src/admin/context/AdminContext';
import { useLanguage } from '@/src/context/LanguageContext';
import { ArrowRightIcon } from 'lucide-react';

const returnDaily7En = [
  { day: 'Tue', returnRate: 2.1 },
  { day: 'Wed', returnRate: 1.6 },
  { day: 'Thu', returnRate: 2.8 },
  { day: 'Fri', returnRate: 1.9 },
  { day: 'Sat', returnRate: 2.4 },
  { day: 'Mon', returnRate: 1.8 },
  { day: 'Today', returnRate: 1.5 },
] as const;

const returnDaily7Fr = [
  { day: 'Mar', returnRate: 2.1 },
  { day: 'Mer', returnRate: 1.6 },
  { day: 'Jeu', returnRate: 2.8 },
  { day: 'Ven', returnRate: 1.9 },
  { day: 'Sam', returnRate: 2.4 },
  { day: 'Lun', returnRate: 1.8 },
  { day: 'Auj.', returnRate: 1.5 },
] as const;

export function RefundReturnRateChart() {
  const { setActivePath, orders } = useAdmin();
  const { lang } = useLanguage();
  const isFr = lang === 'fr';
  const returnDaily7 = isFr ? returnDaily7Fr : returnDaily7En;

  const chartConfig = {
    returnRate: {
      label: isFr ? 'Taux retours & absences %' : 'Return & No-Show %',
      color: 'var(--chart-1)',
    },
  } satisfies ChartConfig;

  const returnedCount = orders.filter((o) => o.status === 'Returned').length;
  const sharePct =
    orders.length > 0
      ? Math.round((returnedCount / orders.length) * 1000) / 10
      : 2.1;

  const first = returnDaily7[0];
  const lastW = returnDaily7.at(-1) ?? first;
  const returnTrendPct =
    first.returnRate > 0
      ? ((lastW.returnRate - first.returnRate) / first.returnRate) * 100
      : 0;

  return (
    <Card className="md:col-span-2">
      <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle>
            {isFr ? 'Taux de retours & absences' : 'Return & No-Show Rate'}
          </CardTitle>
          <CardDescription>
            {isFr ? '7 derniers jours d’ouverture' : 'Last 7 studio days'}
          </CardDescription>
        </div>
        <div className="space-y-1">
          <CardTitle className="text-right tabular-nums">
            {sharePct}%
          </CardTitle>
          <CardDescription>
            {isFr ? 'des commandes retournées' : 'of store orders returned'}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="mt-auto">
        <ChartContainer
          className="aspect-auto h-56 w-full"
          config={chartConfig}
        >
          <LineChart
            accessibilityLayer
            data={[...returnDaily7]}
            margin={{ left: 12, right: 12, top: 12, bottom: 0 }}
          >
            <CartesianGrid horizontal={false} strokeDasharray="3 3" />
            <XAxis
              axisLine={false}
              dataKey="day"
              interval={0}
              minTickGap={8}
              tickLine={false}
              tickMargin={8}
            />
            <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
            <Line
              animationDuration={300}
              dataKey="returnRate"
              dot={false}
              stroke="var(--color-returnRate)"
              strokeWidth={2.5}
              type="monotone"
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
      <CardFooter>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1 text-muted-foreground text-xs">
          <Delta value={returnTrendPct}>
            <DeltaIcon />
            <DeltaValue />
          </Delta>
          <span className="inline-flex min-w-0 text-pretty">
            {isFr ? 'vs début de semaine' : 'vs start of week'}
          </span>
        </div>
        <Button
          className="text-muted-foreground"
          size="xs"
          variant="ghost"
          onClick={() => setActivePath('#/orders/returns')}
        >
          {isFr ? 'Gestion des retours' : 'Returns desk'}
          <ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
        </Button>
      </CardFooter>
    </Card>
  );
}
