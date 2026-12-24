"use client";

import { BarChart, LineChart } from "@mui/x-charts";

import { night } from "@/nightTheme";

const numberFormat = new Intl.NumberFormat("en-GB", {
  maximumFractionDigits: 1,
});

export function formatNumber(value: number) {
  return numberFormat.format(value);
}

/** "14 Dec" */
export function formatDay(value: Date | string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(typeof value === "string" ? new Date(value) : value);
}

const chartSx = {
  width: "100%",
  "& .MuiChartsAxis-line, & .MuiChartsAxis-tick": { display: "none" },
  "& .MuiChartsGrid-line": { stroke: night.line },
} as const;

const tickLabelStyle = { fill: night.muted, fontSize: 13 };

export type ChartPoint = { date: string; value: number };

type ChartProps = {
  points: ChartPoint[];
  label: string;
  unit: string;
  height: number;
  /** A thumbnail: only the shape, without axes or values. */
  isSmall?: boolean;
};

/** The first and last date are enough; a tap shows the ones between. */
function getEndTicks(points: ChartPoint[]) {
  return [...new Set([points[0].date, points[points.length - 1].date])].map(
    (date) => new Date(date),
  );
}

export function TrendChart({
  points,
  label,
  unit,
  height,
  isSmall = false,
}: ChartProps) {
  const highest = Math.max(...points.map((point) => point.value));
  const highestIndex = points.findLastIndex((point) => point.value === highest);

  return (
    <LineChart
      height={height}
      hideLegend
      skipAnimation
      disableAxisListener={isSmall}
      grid={{ horizontal: !isSmall }}
      margin={
        isSmall
          ? { top: 6, bottom: 6, left: 6, right: 6 }
          : { top: 18, bottom: 0, left: 0, right: 24 }
      }
      series={[
        {
          data: points.map((point) => point.value),
          label,
          color: night.accent,
          curve: "linear",
          shape: "circle",
          // One session is a dot; otherwise only the highest one stands out.
          showMark: ({ index }) =>
            points.length === 1 || (!isSmall && index === highestIndex),
          valueFormatter: (value) => `${formatNumber(value ?? 0)} ${unit}`,
        },
      ]}
      xAxis={[
        {
          data: points.map((point) => new Date(point.date)),
          scaleType: "utc",
          position: isSmall ? "none" : "bottom",
          tickInterval: getEndTicks(points),
          tickLabelStyle,
          tickLabelInterval: () => true,
          valueFormatter: formatDay,
        },
      ]}
      yAxis={[
        {
          position: isSmall ? "none" : "left",
          width: 40,
          tickNumber: 4,
          tickLabelStyle,
          valueFormatter: formatNumber,
        },
      ]}
      slotProps={{ tooltip: { trigger: isSmall ? "none" : "axis" } }}
      sx={{
        ...chartSx,
        "& .MuiLineChart-mark": { fill: night.accent, stroke: "none" },
      }}
    />
  );
}

export function WeekChart({
  points,
  label,
  unit,
  height,
  isSmall = false,
}: ChartProps) {
  const weeks = points.map((point) => point.date);

  return (
    <BarChart
      height={height}
      hideLegend
      skipAnimation
      borderRadius={isSmall ? 2 : 4}
      grid={{ horizontal: !isSmall }}
      margin={
        isSmall
          ? { top: 0, bottom: 0, left: 0, right: 0 }
          : { top: 18, bottom: 0, left: 0, right: 8 }
      }
      series={[
        {
          data: points.map((point) => point.value),
          label,
          valueFormatter: (value) => `${formatNumber(value ?? 0)} ${unit}`,
        },
      ]}
      xAxis={[
        {
          data: weeks,
          scaleType: "band",
          position: isSmall ? "none" : "bottom",
          categoryGapRatio: 0.22,
          // This week is still running, so it stands apart.
          colorMap: {
            type: "ordinal",
            values: weeks,
            colors: weeks.map((_week, index) =>
              index === weeks.length - 1 ? night.accent : night.mark,
            ),
          },
          tickLabelStyle,
          tickLabelInterval: (_week, index) =>
            index === 0 || index === weeks.length - 1,
          valueFormatter: (week: string) => formatDay(week),
        },
      ]}
      yAxis={[
        {
          min: 0,
          position: isSmall ? "none" : "left",
          width: 52,
          tickNumber: 4,
          tickLabelStyle,
          valueFormatter: formatNumber,
        },
      ]}
      slotProps={{ tooltip: { trigger: isSmall ? "none" : "axis" } }}
      sx={chartSx}
    />
  );
}
