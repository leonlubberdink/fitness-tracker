import { requireUser } from "@/features/auth/session";
import { requireWorkoutTemplateForEditing } from "@/features/workout-templates/queries";

import { WorkoutEditor } from "./workout-editor";

type WorkoutEditorPageProps = {
  params: Promise<{ templateId: string }>;
};

export default async function WorkoutEditorPage({
  params,
}: WorkoutEditorPageProps) {
  const user = await requireUser();
  const { templateId } = await params;
  const workout = await requireWorkoutTemplateForEditing(user.id, templateId);
  const usedExerciseIds = new Set(
    workout.exercises.map((exercise) => exercise.exerciseId),
  );

  return (
    <WorkoutEditor
      workout={{
        id: workout.id,
        name: workout.name,
        description: workout.description ?? "",
        isReady: workout.isReadyToStart,
        exercises: workout.exercises.map((exercise) => ({
          id: exercise.id,
          name: exercise.exerciseName,
          setsReps: exercise.setsReps ?? "",
          restTime: exercise.restTime ?? "",
          notes: exercise.notes ?? "",
        })),
      }}
      exerciseOptions={workout.exerciseOptions
        .filter((exercise) => !usedExerciseIds.has(exercise.id))
        .map(({ id, name, categories, category, defaultUnit }) => ({
          id,
          name,
          categories,
          category,
          defaultUnit,
        }))}
    />
  );
}
