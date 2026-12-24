import { requireUser } from "@/features/auth/session";
import { getExercisesForUser } from "@/features/exercises/queries";

import { ExercisesScreen } from "./exercises-screen";

export default async function ExercisesPage() {
  const user = await requireUser();
  const exercises = await getExercisesForUser(user.id);

  return (
    <ExercisesScreen
      exercises={exercises.map(
        ({ id, name, categories, category, defaultUnit }) => ({
          id,
          name,
          categories,
          category,
          defaultUnit,
        }),
      )}
    />
  );
}
