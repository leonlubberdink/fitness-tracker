import { requireUser } from "@/features/auth/session";
import { getWorkoutTemplatesForUser } from "@/features/workout-templates/queries";

import { WorkoutsScreen } from "./workouts-screen";

export default async function WorkoutsPage() {
  const user = await requireUser();
  const workouts = await getWorkoutTemplatesForUser(user.id);

  return (
    <WorkoutsScreen
      workouts={workouts.map((workout) => ({
        id: workout.id,
        name: workout.name,
        exerciseNames: workout.exercises.map(
          (exercise) => exercise.exerciseName,
        ),
        isReady: workout.isReadyToStart,
      }))}
    />
  );
}
