import { z } from "zod";
import { notFound } from "next/navigation";

import { requireUser } from "@/features/auth/session";
import { requireClosedWorkoutSession } from "@/features/workouts/queries";
import { formatDateForDisplay, formatInstantForDisplay } from "@/lib/date";
import type { ExerciseUnit } from "@/lib/exercise-units";

import {
  formatDuration,
  formatSetCount,
  getEndingLabel,
} from "../session-labels";
import { SessionScreen } from "./session-screen";

type SessionPageProps = {
  params: Promise<{ sessionId: string }>;
};

type SessionSet = Awaited<
  ReturnType<typeof requireClosedWorkoutSession>
>["entries"][number]["sets"][number];

export default async function SessionPage({ params }: SessionPageProps) {
  const user = await requireUser();
  const { sessionId } = await params;

  if (!z.uuid().safeParse(sessionId).success) {
    notFound();
  }

  const session = await requireClosedWorkoutSession(user.id, sessionId);
  const formatDate = (options: Intl.DateTimeFormatOptions) =>
    formatDateForDisplay(session.performedOn, "UTC", options);
  const formatTime = (time: Date) =>
    formatInstantForDisplay(time, user.timeZone, { timeStyle: "short" });
  const duration = formatDuration(session.startedAt, session.endedAt);
  const setCount = session.entries.reduce(
    (total, entry) => total + entry.sets.length,
    0,
  );

  return (
    <SessionScreen
      id={session.id}
      name={session.name}
      date={formatDate({ weekday: "long", day: "numeric", month: "long" })}
      newWorkoutName={`${session.name} ${formatDate({ day: "numeric", month: "short" })}`}
      facts={[
        getEndingLabel(session.status),
        duration && session.endedAt
          ? `${formatTime(session.startedAt)} to ${formatTime(session.endedAt)}`
          : null,
        formatSetCount(setCount),
        session.bodyweightKg === null
          ? null
          : `bodyweight ${session.bodyweightKg} kg`,
      ]
        .filter(Boolean)
        .join(" · ")}
      exercises={session.entries.map((entry) => ({
        id: entry.id,
        name: entry.exerciseNameSnapshot,
        isSkipped: entry.status === "skipped",
        sets: entry.sets.map((set) => ({
          id: set.id,
          text: formatSetChip(entry.unitSnapshot, set),
          detail: [
            set.setType === "warmup" ? "warm-up" : null,
            set.rir === null ? null : `${set.rir} left`,
            set.repsBasis === "per_side" ? "per side" : null,
          ]
            .filter(Boolean)
            .join(" · "),
        })),
      }))}
    />
  );
}

/** Short enough for three in a row: "64 × 7", "+5 × 8", "45 sec". */
function formatSetChip(unit: ExerciseUnit, { reps, weight }: SessionSet) {
  if (reps === null || weight === null) {
    return "Not recorded";
  }

  if (unit === "time") {
    return reps === 1 ? `${weight} sec` : `${weight} sec × ${reps}`;
  }

  if (unit === "bodyweight") {
    const sign = weight < 0 ? "−" : "+";
    return weight === 0
      ? `${reps} reps`
      : `${sign}${Math.abs(weight)} × ${reps}`;
  }

  return `${weight} × ${reps}`;
}
