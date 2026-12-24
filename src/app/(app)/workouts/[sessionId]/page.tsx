import { requireUser } from "@/features/auth/session";
import { saveActiveWorkoutAsTemplateAction } from "@/features/workout-templates/actions";
import {
  addExerciseEntryAction,
  advanceWorkoutExerciseAction,
  completeWorkoutSessionAction,
  createSetAction,
  removeExerciseEntryAction,
  removeSetAction,
  reorderWorkoutEntriesAction,
  updateSetAction,
  updateWorkoutSessionBodyweightAction,
} from "@/features/workouts/actions";
import { requireWorkoutSessionForLogging } from "@/features/workouts/queries";
import { formatDateForDisplay } from "@/lib/date";

import { WorkoutScreen } from "./workout-screen";

type WorkoutPageProps = {
  params: Promise<{
    sessionId: string;
  }>;
  searchParams?: Promise<{
    error?: string;
    success?: string;
  }>;
};

export default async function WorkoutPage({
  params,
  searchParams,
}: WorkoutPageProps) {
  const user = await requireUser();
  const { sessionId } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const session = await requireWorkoutSessionForLogging(user.id, sessionId);
  const errorMessage = resolvedSearchParams?.error?.trim();
  const successMessage = resolvedSearchParams?.success?.trim();
  const activeEntry =
    session.entries.find(
      (entry) => entry.sortOrder === session.activeEntrySortOrder,
    ) ??
    session.entries.at(-1) ??
    null;
  const date = formatDateForDisplay(session.performedOn, user.timeZone, {
    day: "numeric",
    month: "short",
  });

  return (
    <WorkoutScreen
      sessionId={session.id}
      title={session.workoutTemplateName ?? "Workout"}
      workoutNotes={session.workoutTemplateDescription}
      suggestedWorkoutName={`Workout ${date}`}
      bodyweightKg={session.bodyweightKg}
      currentBodyweightKg={user.currentBodyweightKg}
      activeEntryId={activeEntry?.id ?? null}
      entries={session.entries.map((entry) => ({
        id: entry.id,
        name: entry.exerciseNameSnapshot,
        category: entry.exerciseCategorySnapshot,
        unit: entry.unitSnapshot,
        setsReps: entry.setsRepsSnapshot,
        restTime: entry.restTimeSnapshot,
        notes: entry.notesSnapshot,
        nextLoadRecommendation: entry.nextLoadRecommendation,
        previousSets: entry.previousSets.map(({ reps, weight }) => ({
          reps,
          weight,
        })),
        previousRecommendation:
          entry.previousSets[0]?.nextLoadRecommendation ?? null,
        sets: entry.sets.map((set) => ({
          id: set.id,
          reps: set.reps,
          weight: set.weight,
          rir: set.rir,
          setType: set.setType,
          repsBasis: set.repsBasis,
        })),
      }))}
      exerciseOptions={session.exerciseOptions}
      initialNotice={
        errorMessage
          ? { severity: "error", text: errorMessage }
          : successMessage
            ? { severity: "success", text: successMessage }
            : null
      }
      actions={{
        createSet: createSetAction,
        updateSet: updateSetAction,
        removeSet: removeSetAction,
        advance: advanceWorkoutExerciseAction,
        complete: completeWorkoutSessionAction,
        addExercise: addExerciseEntryAction,
        removeExercise: removeExerciseEntryAction,
        reorder: reorderWorkoutEntriesAction,
        updateBodyweight: updateWorkoutSessionBodyweightAction,
        saveAsWorkout: saveActiveWorkoutAsTemplateAction,
      }}
    />
  );
}
