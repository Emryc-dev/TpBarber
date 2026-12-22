'use client';

import React from 'react';
import { LabelList, Pie, PieChart } from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/admin/components/ui/card';
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
} from '@/src/admin/components/ui/chart';
import { useLanguage } from '@/src/context/LanguageContext';

export type CategoryMixDatum = {
  category: string;
  share: number;
};

const SLICE_PALETTE = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
] as const;

const MAX_NAMED_SLICES = 4;
const periodDays = 7;

const dataEn = [
  { category: 'Skin Fades & Cuts', share: 38 },
  { category: 'Beard Rituals', share: 24 },
  { category: 'Full Packages', share: 19 },
  { category: 'Beard & Hair Care', share: 12 },
  { category: 'Tools & Kits', share: 7 },
] as const satisfies readonly CategoryMixDatum[];

const dataFr = [
  { category: 'Dégradés & Coupes', share: 38 },
  { category: 'Rituels Barbe', share: 24 },
  { category: 'Forfaits Complets', share: 19 },
  { category: 'Soins Barbe & Cheveux', share: 12 },
  { category: 'Outils & Kits', share: 7 },
] as const satisfies readonly CategoryMixDatum[];

function consolidateTopFourAndOthers(
  rows: readonly CategoryMixDatum[],
  othersLabel: string
): CategoryMixDatum[] {
  if (rows.length <= MAX_NAMED_SLICES) {
    return [...rows];
  }
  const sorted = [...rows].sort((a, b) => b.share - a.share);
  const head = sorted.slice(0, MAX_NAMED_SLICES);
  const tail = sorted.slice(MAX_NAMED_SLICES);
  const othersShare = tail.reduce((sum, row) => sum + row.share, 0);
  return [...head, { category: othersLabel, share: othersShare }];
}

type SliceRow = {
  key: string;
  category: string;
  share: number;
  fill: string;
};

function buildSlices(
  rows: readonly CategoryMixDatum[],
  shareLabel: string
): {
  chartConfig: ChartConfig;
  pieData: SliceRow[];
} {
  const chartConfig: ChartConfig = {
    share: {
      label: shareLabel,
    },
  };

  const pieData: SliceRow[] = rows.map((row, i) => {
    const key = `s${i}`;
    const color = SLICE_PALETTE[i % SLICE_PALETTE.length];
    chartConfig[key] = {
      label: row.category,
      color,
    };
    return {
      key,
      category: row.category,
      share: row.share,
      fill: `var(--color-${key})`,
    };
  });

  return { chartConfig, pieData };
}

export function CategoryRankChart() {
  const { lang } = useLanguage();
  const isFr = lang === 'fr';
  const { chartConfig, pieData } = React.useMemo(
    () =>
      buildSlices(
        consolidateTopFourAndOthers(
          isFr ? dataFr : dataEn,
          isFr ? 'Outils & Kits' : 'Tools & Kits'
        ),
        isFr ? 'Part' : 'Share'
      ),
    [isFr]
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {isFr ? 'Répartition par catégorie' : 'Revenue Share by Category'}
        </CardTitle>
        <CardDescription>
          {isFr
            ? `${periodDays} derniers jours · Prestations & Boutique.`
            : `Last ${periodDays} days · Services & Store.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="my-auto p-0">
        <ChartContainer
          className="aspect-auto h-72 w-full"
          config={chartConfig}
        >
          <PieChart accessibilityLayer>
            <Pie
              animationDuration={300}
              cornerRadius={4}
              data={pieData}
              dataKey="share"
              innerRadius={50}
              nameKey="key"
              outerRadius="88%"
              stroke="var(--card)"
              strokeWidth={4}
            >
              <LabelList
                className="fill-white font-medium text-[11px]"
                dataKey="share"
                fill="currentColor"
                fontWeight={600}
                formatter={(label) => {
                  const n = Number(label);
                  return Number.isFinite(n) ? `${n}%` : String(label ?? '');
                }}
                position="inside"
                stroke="none"
              />
            </Pie>
            <ChartLegend
              content={
                <ChartLegendContent
                  className="flex flex-wrap gap-3 pt-2"
                  nameKey="key"
                />
              }
            />
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
