export type WorkoutActionResult = {
  error?: string;
  message?: string;
};

class WorkoutActionError extends Error {}

/** Stops a workout action, rolling back an open transaction, with a message for the user. */
export function failWorkoutAction(message: string): never {
  throw new WorkoutActionError(message);
}

/**
 * Reports the outcome to the caller instead of redirecting back to the workout.
 * A redirect would make the browser scroll to the top on every logged set.
 */
export async function runWorkoutAction(
  action: () => Promise<string | void>,
): Promise<WorkoutActionResult> {
  try {
    const message = await action();
    return message ? { message } : {};
  } catch (error) {
    if (error instanceof WorkoutActionError) {
      return { error: error.message };
    }

    throw error;
  }
}
