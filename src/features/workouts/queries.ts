import {
  closedSessionPredicate,
  recordedWorkSetPredicate,
  openSessionPredicate,
} from "@/features/workouts/predicates";
import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  inArray,
  sql,
} from "drizzle-orm";
import { notFound } from "next/navigation";

import { db } from "@/db/client";
import {
  workoutTemplates,
  workoutExerciseEntries,
  workoutSessions,
  workoutSets,
} from "@/db/schema";
import { formatStoredExerciseCategories } from "@/features/exercises/categories";
import { searchExercisesForUser } from "@/features/exercises/queries";
import type { ExerciseUnit } from "@/lib/exercise-units";
import type { LoadRecommendation } from "./load-recommendations";

type WorkoutEntryRow = typeof workoutExerciseEntries.$inferSelect;
type WorkoutSetRow = typeof workoutSets.$inferSelect;

type PreviousExerciseSet = {
  entryId: string;
  performedOn: string;
  reps: number;
  setNumber: number;
  weight: number;
  sessionBodyweightKg: number | null;
  unit: ExerciseUnit;
  nextLoadRecommendation: LoadRecommendation | null;
};

function groupEntriesWithSets(
  entries: WorkoutEntryRow[],
  sets: WorkoutSetRow[],
  previousSetsByExerciseId: Map<string, PreviousExerciseSet[]>,
) {
  return entries.map((entry) => ({
    ...entry,
    exerciseCategorySnapshot: formatStoredExerciseCategories(
      entry.exerciseCategorySnapshot,
    ),
    // Every recorded set from the last time this exercise was done, in order.
    previousSets: entry.exerciseId
      ? (previousSetsByExerciseId.get(entry.exerciseId) ?? [])
      : [],
    sets: sets.filter((set) => set.workoutExerciseEntryId === entry.id),
  }));
}

export async function getOpenWorkoutSessionForUser(userId: string) {
  const [session] = await db
    .select({
      id: workoutSessions.id,
      performedOn: workoutSessions.performedOn,
      bodyweightKg: workoutSessions.bodyweightKg,
      startedAt: workoutSessions.startedAt,
      completedAt: workoutSessions.completedAt,
      endedAt: workoutSessions.endedAt,
      status: workoutSessions.status,
      activeEntrySortOrder: workoutSessions.activeEntrySortOrder,
    })
    .from(workoutSessions)
    .where(and(eq(workoutSessions.userId, userId), openSessionPredicate()))
    .orderBy(desc(workoutSessions.startedAt))
    .limit(1);

  return session ?? null;
}

export async function getExerciseOptionsForUser(userId: string) {
  return searchExercisesForUser(userId);
}

/** Every recorded set from the last time each exercise was done. */
export async function getPreviousSetsByExerciseId(
  userId: string,
  exerciseIds: string[],
) {
  const previousSetsByExerciseId = new Map<string, PreviousExerciseSet[]>();

  if (exerciseIds.length > 0) {
    const previousSetRows = await db
      .select({
        entryId: workoutExerciseEntries.id,
        exerciseId: workoutExerciseEntries.exerciseId,
        performedOn: workoutSessions.performedOn,
        sessionBodyweightKg: workoutSessions.bodyweightKg,
        unit: workoutExerciseEntries.unitSnapshot,
        nextLoadRecommendation: workoutExerciseEntries.nextLoadRecommendation,
        reps: workoutSets.reps,
        setNumber: workoutSets.setNumber,
        weight: workoutSets.weight,
      })
      .from(workoutSets)
      .innerJoin(
        workoutExerciseEntries,
        eq(workoutSets.workoutExerciseEntryId, workoutExerciseEntries.id),
      )
      .innerJoin(
        workoutSessions,
        eq(workoutExerciseEntries.workoutSessionId, workoutSessions.id),
      )
      .where(
        and(
          eq(workoutSessions.userId, userId),
          inArray(workoutExerciseEntries.exerciseId, exerciseIds),
          closedSessionPredicate(),
          recordedWorkSetPredicate(),
        ),
      )
      .orderBy(
        desc(workoutSessions.performedOn),
        desc(workoutSessions.startedAt),
        desc(workoutExerciseEntries.sortOrder),
        desc(workoutSets.setNumber),
      );

    for (const previousSet of previousSetRows) {
      if (
        previousSet.exerciseId === null ||
        previousSet.reps === null ||
        previousSet.weight === null
      ) {
        continue;
      }

      const collectedSets =
        previousSetsByExerciseId.get(previousSet.exerciseId) ?? [];

      // Rows arrive newest first, so the first entry seen is the latest one.
      if (
        collectedSets.length > 0 &&
        collectedSets[0].entryId !== previousSet.entryId
      ) {
        continue;
      }

      previousSetsByExerciseId.set(previousSet.exerciseId, [
        {
          ...previousSet,
          reps: previousSet.reps,
          weight: previousSet.weight,
        },
        ...collectedSets,
      ]);
    }
  }

  return previousSetsByExerciseId;
}

export async function getWorkoutSessionForLogging(
  userId: string,
  sessionId: string,
) {
  const [session] = await db
    .select({
      id: workoutSessions.id,
      performedOn: workoutSessions.performedOn,
      bodyweightKg: workoutSessions.bodyweightKg,
      startedAt: workoutSessions.startedAt,
      completedAt: workoutSessions.completedAt,
      endedAt: workoutSessions.endedAt,
      status: workoutSessions.status,
      activeEntrySortOrder: workoutSessions.activeEntrySortOrder,
      workoutTemplateDescription: workoutTemplates.description,
      workoutTemplateName: workoutTemplates.name,
    })
    .from(workoutSessions)
    .leftJoin(
      workoutTemplates,
      eq(workoutSessions.workoutTemplateId, workoutTemplates.id),
    )
    .where(
      and(
        eq(workoutSessions.id, sessionId),
        eq(workoutSessions.userId, userId),
        openSessionPredicate(),
      ),
    )
    .limit(1);

  if (!session) {
    return null;
  }

  const [entryRows, setRows, exerciseOptions] = await Promise.all([
    db
      .select(getTableColumns(workoutExerciseEntries))
      .from(workoutExerciseEntries)
      .where(eq(workoutExerciseEntries.workoutSessionId, session.id))
      .orderBy(asc(workoutExerciseEntries.sortOrder)),
    db
      .select(getTableColumns(workoutSets))
      .from(workoutSets)
      .innerJoin(
        workoutExerciseEntries,
        eq(workoutSets.workoutExerciseEntryId, workoutExerciseEntries.id),
      )
      .where(eq(workoutExerciseEntries.workoutSessionId, session.id))
      .orderBy(
        asc(workoutExerciseEntries.sortOrder),
        asc(workoutSets.setNumber),
      ),
    getExerciseOptionsForUser(userId),
  ]);

  const exerciseIds = [
    ...new Set(
      entryRows
        .map((entry) => entry.exerciseId)
        .filter((exerciseId): exerciseId is string => exerciseId !== null),
    ),
  ];
  const previousSetsByExerciseId = await getPreviousSetsByExerciseId(
    userId,
    exerciseIds,
  );

  return {
    ...session,
    exerciseOptions,
    entries: groupEntriesWithSets(entryRows, setRows, previousSetsByExerciseId),
  };
}

export async function requireWorkoutSessionForLogging(
  userId: string,
  sessionId: string,
) {
  const session = await getWorkoutSessionForLogging(userId, sessionId);

  if (!session) {
    notFound();
  }

  return session;
}

const closedSessionColumns = {
  id: workoutSessions.id,
  performedOn: workoutSessions.performedOn,
  bodyweightKg: workoutSessions.bodyweightKg,
  startedAt: workoutSessions.startedAt,
  // Older workouts have only a completion time.
  endedAt:
    sql<Date | null>`coalesce(${workoutSessions.endedAt}, ${workoutSessions.completedAt})`.mapWith(
      workoutSessions.endedAt,
    ),
  status: workoutSessions.status,
  workoutName: workoutTemplates.name,
};

/** The workout's name, or its first exercise when no workout is linked. */
function getSessionName(
  workoutName: string | null,
  firstExerciseName: string | null | undefined,
) {
  return workoutName ?? firstExerciseName ?? "Workout";
}

export async function getWorkoutHistoryForUser(userId: string) {
  const [sessions, entries] = await Promise.all([
    db
      .select(closedSessionColumns)
      .from(workoutSessions)
      .leftJoin(
        workoutTemplates,
        eq(workoutSessions.workoutTemplateId, workoutTemplates.id),
      )
      .where(and(eq(workoutSessions.userId, userId), closedSessionPredicate()))
      .orderBy(
        desc(workoutSessions.performedOn),
        desc(workoutSessions.startedAt),
        desc(workoutSessions.id),
      ),
    db
      .select({
        sessionId: workoutExerciseEntries.workoutSessionId,
        name: workoutExerciseEntries.exerciseNameSnapshot,
        setCount: count(workoutSets.id),
      })
      .from(workoutExerciseEntries)
      .innerJoin(
        workoutSessions,
        eq(workoutExerciseEntries.workoutSessionId, workoutSessions.id),
      )
      .leftJoin(
        workoutSets,
        eq(workoutSets.workoutExerciseEntryId, workoutExerciseEntries.id),
      )
      .where(and(eq(workoutSessions.userId, userId), closedSessionPredicate()))
      .groupBy(workoutExerciseEntries.id)
      .orderBy(asc(workoutExerciseEntries.sortOrder)),
  ]);
  const totals = new Map<string, { firstName: string; setCount: number }>();

  for (const entry of entries) {
    const total = totals.get(entry.sessionId);

    if (total) {
      total.setCount += entry.setCount;
    } else {
      totals.set(entry.sessionId, {
        firstName: entry.name,
        setCount: entry.setCount,
      });
    }
  }

  return sessions.map(({ workoutName, ...session }) => ({
    ...session,
    name: getSessionName(workoutName, totals.get(session.id)?.firstName),
    setCount: totals.get(session.id)?.setCount ?? 0,
  }));
}

export async function requireClosedWorkoutSession(
  userId: string,
  sessionId: string,
) {
  const [session] = await db
    .select(closedSessionColumns)
    .from(workoutSessions)
    .leftJoin(
      workoutTemplates,
      eq(workoutSessions.workoutTemplateId, workoutTemplates.id),
    )
    .where(
      and(
        eq(workoutSessions.id, sessionId),
        eq(workoutSessions.userId, userId),
        closedSessionPredicate(),
      ),
    )
    .limit(1);

  if (!session) {
    notFound();
  }

  const [entryRows, setRows] = await Promise.all([
    db
      .select()
      .from(workoutExerciseEntries)
      .where(eq(workoutExerciseEntries.workoutSessionId, sessionId))
      .orderBy(asc(workoutExerciseEntries.sortOrder)),
    db
      .select(getTableColumns(workoutSets))
      .from(workoutSets)
      .innerJoin(
        workoutExerciseEntries,
        eq(workoutSets.workoutExerciseEntryId, workoutExerciseEntries.id),
      )
      .where(eq(workoutExerciseEntries.workoutSessionId, sessionId))
      .orderBy(asc(workoutSets.setNumber)),
  ]);
  const { workoutName, ...details } = session;

  return {
    ...details,
    name: getSessionName(workoutName, entryRows[0]?.exerciseNameSnapshot),
    entries: groupEntriesWithSets(entryRows, setRows, new Map()),
  };
}
