"use client";

import { useState, useTransition, type ReactNode } from "react";

import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useRouter } from "next/navigation";

import { ExerciseFinder } from "@/app/(app)/exercises/exercise-finder";
import { cardSx, NightPage } from "@/components/app/NightPage";
import { useNotices } from "@/components/app/notices";
import { Sheet } from "@/components/app/Sheet";
import { parseStoredExerciseCategories } from "@/features/exercises/categories";
import type {
  StatisticsBodyweightTrendPoint,
  StatisticsExerciseOption,
  StatisticsExerciseProgression,
  StatisticsWeeklyTrendPoint,
} from "@/features/statistics/core";
import { night } from "@/nightTheme";

import { ExportButton } from "../history/export-sheet";
import {
  formatDay,
  formatNumber,
  TrendChart,
  WeekChart,
  type ChartPoint,
} from "./charts";

type StatsScreenProps = {
  hasCompletedWorkouts: boolean;
  exerciseOptions: StatisticsExerciseOption[];
  exercise: StatisticsExerciseProgression | null;
  weeks: StatisticsWeeklyTrendPoint[];
  bodyweights: StatisticsBodyweightTrendPoint[];
};

type SheetName = "exercises" | "sessions" | "volume" | "bodyweight";

/** Everything here covers the last 12 weeks. */
export function StatsScreen({
  hasCompletedWorkouts,
  exerciseOptions,
  exercise,
  weeks,
  bodyweights,
}: StatsScreenProps) {
  const router = useRouter();
  const { notify, bar } = useNotices();
  const [isPending, startTransition] = useTransition();
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const closeSheet = () => setSheet(null);
  const volumePoints = weeks.map((week) => ({
    date: week.weekStart,
    value: Math.round(week.volumeKg),
  }));
  const bodyweightPoints = bodyweights.map((point) => ({
    date: point.performedOn,
    value: point.bodyweightKg,
  }));

  return (
    <NightPage
      title="Progress"
      hasTabs
      notices={bar}
      actions={<ExportButton notify={notify} />}
    >
      {weeks.length === 0 ? (
        <Typography color="text.secondary" sx={{ ...cardSx, p: 4 }}>
          {hasCompletedWorkouts
            ? "No workouts in the last 12 weeks."
            : "Your progress appears here after your first workout."}
        </Typography>
      ) : null}

      {exercise ? (
        <Box
          component="section"
          aria-label={exercise.exerciseLabel}
          aria-busy={isPending}
          sx={{
            ...cardSx,
            p: 4,
            opacity: isPending ? 0.5 : 1,
            transition: "opacity 160ms",
          }}
        >
          <ButtonBase
            type="button"
            aria-label={`${exercise.exerciseLabel}, choose another exercise`}
            onClick={() => setSheet("exercises")}
            sx={{
              gap: 1,
              minHeight: 44,
              mt: -1.5,
              borderRadius: "10px",
              fontSize: 18,
              fontWeight: 650,
              letterSpacing: "-0.02em",
              textAlign: "left",
              "&.Mui-focusVisible": { outline: `2px solid ${night.accent}` },
            }}
          >
            {exercise.exerciseLabel}
            <ExpandMoreRounded sx={{ color: night.accent }} />
          </ButtonBase>
          <ExerciseTrend exercise={exercise} />
          <Button
            variant="text"
            color="inherit"
            onClick={() => setSheet("sessions")}
            sx={{ minHeight: 44, mt: 1, mb: -2, ml: -2, fontSize: 15 }}
          >
            See every workout
          </Button>
        </Box>
      ) : null}

      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 3 }}>
        {volumePoints.length > 0 ? (
          <SmallCard
            title="Weekly volume"
            value={`${formatNumber(volumePoints[volumePoints.length - 1].value)} kg`}
            detail="This week"
            onOpen={() => setSheet("volume")}
          >
            <WeekChart
              points={volumePoints}
              label="Volume"
              unit="kg"
              height={64}
              isSmall
            />
          </SmallCard>
        ) : null}
        {bodyweightPoints.length > 0 ? (
          <SmallCard
            title="Bodyweight"
            value={`${formatNumber(bodyweightPoints[bodyweightPoints.length - 1].value)} kg`}
            detail={getBodyweightChange(bodyweightPoints)}
            onOpen={() => setSheet("bodyweight")}
          >
            <TrendChart
              points={bodyweightPoints}
              label="Bodyweight"
              unit="kg"
              height={64}
              isSmall
            />
          </SmallCard>
        ) : null}
      </Box>

      <Sheet
        open={sheet === "exercises"}
        title="Choose an exercise"
        onClose={closeSheet}
      >
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 3,
            minHeight: 0,
            pt: 2,
          }}
        >
          <ExerciseFinder
            exercises={exerciseOptions.map((option) => ({
              id: option.key,
              name: option.label,
              categories: parseStoredExerciseCategories(option.category),
              category: option.category,
              defaultUnit: option.unit,
            }))}
            emptyText="No exercises in the last 12 weeks."
            onSelect={({ id }) => {
              closeSheet();
              startTransition(() =>
                router.replace(
                  `/statistics?exercise=${encodeURIComponent(id)}`,
                  { scroll: false },
                ),
              );
            }}
            // A fixed height keeps the sheet still while results change.
            listSx={{ height: "52dvh", px: 1, overflowY: "auto" }}
          />
        </Box>
      </Sheet>

      <Sheet
        open={sheet === "sessions"}
        title={exercise?.exerciseLabel ?? ""}
        onClose={closeSheet}
      >
        <ValueTable
          columns={["Date", "Best set", "Sets"]}
          rows={(exercise?.details ?? []).map((detail) => ({
            key: detail.sessionId,
            cells: [
              formatDay(detail.performedOn),
              detail.bestSetLabel,
              String(detail.totalSets),
            ],
          }))}
        />
      </Sheet>

      <Sheet
        open={sheet === "volume"}
        title="Weekly volume"
        onClose={closeSheet}
      >
        <Typography color="text.secondary" sx={{ px: 1, pb: 3, fontSize: 15 }}>
          Weight times reps, without warm-ups.
        </Typography>
        {volumePoints.length > 0 ? (
          <WeekChart
            points={volumePoints}
            label="Volume"
            unit="kg"
            height={220}
          />
        ) : null}
        <ValueTable
          columns={["Week of", "Volume"]}
          rows={toRows(volumePoints)}
        />
      </Sheet>

      <Sheet
        open={sheet === "bodyweight"}
        title="Bodyweight"
        onClose={closeSheet}
      >
        {bodyweightPoints.length > 0 ? (
          <TrendChart
            points={bodyweightPoints}
            label="Bodyweight"
            unit="kg"
            height={220}
          />
        ) : null}
        <ValueTable
          columns={["Date", "Bodyweight"]}
          rows={toRows(bodyweightPoints)}
        />
      </Sheet>
    </NightPage>
  );
}

function ExerciseTrend({
  exercise,
}: {
  exercise: StatisticsExerciseProgression;
}) {
  const unit = exercise.chartMetric === "duration" ? "sec" : "kg";
  const points = exercise.points.map((point) => ({
    date: point.performedOn,
    value: point.value,
  }));
  const best = Math.max(...points.map((point) => point.value));
  const gain = best - points[0].value;

  return (
    <>
      <Typography
        sx={{
          fontSize: 52,
          fontWeight: 600,
          lineHeight: 1,
          letterSpacing: "-0.05em",
        }}
      >
        {formatNumber(best)} {unit}
      </Typography>
      <Typography
        color="text.secondary"
        sx={{ mt: 2, mb: 3, fontSize: 15, lineHeight: 1.35 }}
      >
        {exercise.chartMetricLabel}
        {gain > 0
          ? `, ${formatNumber(gain)} ${unit} up in 12 weeks`
          : " in 12 weeks"}
      </Typography>
      <TrendChart
        points={points}
        label={exercise.chartMetricLabel}
        unit={unit}
        height={180}
      />
    </>
  );
}

function SmallCard({
  title,
  value,
  detail,
  onOpen,
  children,
}: {
  title: string;
  value: string;
  detail: string;
  onOpen: () => void;
  children: ReactNode;
}) {
  return (
    <ButtonBase
      type="button"
      onClick={onOpen}
      sx={{
        ...cardSx,
        display: "block",
        minWidth: 0,
        p: 3.5,
        textAlign: "left",
        "&.Mui-focusVisible": { outline: `2px solid ${night.accent}` },
      }}
    >
      <Box
        component="span"
        sx={{ display: "block", fontSize: 15, fontWeight: 650 }}
      >
        {title}
      </Box>
      <Box
        component="span"
        sx={{
          display: "block",
          mt: 1,
          fontSize: 24,
          fontWeight: 650,
          letterSpacing: "-0.03em",
        }}
      >
        {value}
      </Box>
      <Box
        component="span"
        sx={{ display: "block", mb: 3, color: night.muted, fontSize: 13 }}
      >
        {detail}
      </Box>
      <Box
        component="span"
        aria-hidden
        sx={{ display: "block", pointerEvents: "none" }}
      >
        {children}
      </Box>
    </ButtonBase>
  );
}

function ValueTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: { key: string; cells: string[] }[];
}) {
  return (
    <Box
      component="table"
      sx={{
        width: "100%",
        mt: 3,
        borderCollapse: "collapse",
        fontSize: 15,
        "& th, & td": {
          px: 1,
          py: 2.5,
          textAlign: "left",
          borderBottom: `1px solid ${night.line}`,
        },
        "& th": { color: night.muted, fontSize: 14, fontWeight: 400 },
        "& th:last-child, & td:last-child": { textAlign: "right" },
      }}
    >
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column} scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key}>
            {row.cells.map((cell, index) => (
              <td key={columns[index]}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </Box>
  );
}

/** Newest first. */
function toRows(points: ChartPoint[]) {
  return points
    .map((point, index) => ({
      key: String(index),
      cells: [formatDay(point.date), `${formatNumber(point.value)} kg`],
    }))
    .reverse();
}

function getBodyweightChange(points: ChartPoint[]) {
  const [first] = points;
  const change = points[points.length - 1].value - first.value;

  if (points.length === 1) {
    return `On ${formatDay(first.date)}`;
  }

  return change === 0
    ? `Same as ${formatDay(first.date)}`
    : `${change > 0 ? "+" : "−"}${formatNumber(Math.abs(change))} kg since ${formatDay(first.date)}`;
}
