import type { ExerciseUnit } from "@/lib/exercise-units";

type RecordedSet = { reps: number | null; weight: number | null };

export function formatLoad(unit: ExerciseUnit, value: number) {
  if (unit === "time") {
    return `${value} sec`;
  }

  if (unit === "bodyweight") {
    if (value === 0) {
      return "Bodyweight";
    }

    return `${value > 0 ? "+" : "−"}${Math.abs(value)} kg`;
  }

  return `${value} kg`;
}

export function formatSet(unit: ExerciseUnit, { reps, weight }: RecordedSet) {
  if (reps === null || weight === null) {
    return "Not recorded";
  }

  return `${formatLoad(unit, weight)} × ${reps}`;
}

/** "64 kg × 7, 6, 5": the load is repeated only where it changed. */
export function formatSetList(
  unit: ExerciseUnit,
  sets: { reps: number; weight: number }[],
) {
  return sets
    .map((set, index) =>
      index > 0 && sets[index - 1].weight === set.weight
        ? String(set.reps)
        : formatSet(unit, set),
    )
    .join(", ");
}

/** Reads the set count from free text such as "4 x 6-8"; null when there is none. */
export function getPlannedSetCount(setsReps: string | null) {
  const match = setsReps?.match(/^\s*(\d{1,2})\s*[x×*]/i);
  const count = match ? Number.parseInt(match[1], 10) : 0;

  return count > 0 ? count : null;
}

/** Accepts the decimal comma that many phone keyboards offer. */
export function normalizeDecimal(value: string) {
  return value.trim().replace(",", ".").replace("−", "-");
}

export function stepValue(value: string, step: number, min: number | null) {
  const current = Number.parseFloat(normalizeDecimal(value));
  const next =
    Math.round(((Number.isFinite(current) ? current : 0) + step) * 100) / 100;

  return String(min === null ? next : Math.max(min, next));
}
