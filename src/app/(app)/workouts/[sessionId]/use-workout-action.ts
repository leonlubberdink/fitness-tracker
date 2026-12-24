"use client";

import { useCallback, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";

import type { WorkoutActionResult } from "@/features/workouts/action-result";

export type WorkoutAction = (
  formData: FormData,
) => Promise<WorkoutActionResult>;

export type Notice = { severity: "error" | "success"; text: string };

type RunOptions = {
  /** Runs inside the transition, before the request. */
  optimistic?: () => void;
  onSuccess?: () => void;
};

/** Runs a workout action in place: the page keeps its position and its input. */
export function useWorkoutAction(notify: (notice: Notice) => void) {
  const [isPending, startTransition] = useTransition();

  const run = useCallback(
    (
      action: WorkoutAction,
      fields: Record<string, string | string[]>,
      { optimistic, onSuccess }: RunOptions = {},
    ) => {
      const formData = new FormData();

      for (const [name, value] of Object.entries(fields)) {
        for (const item of Array.isArray(value) ? value : [value]) {
          formData.append(name, item);
        }
      }

      startTransition(async () => {
        optimistic?.();

        try {
          const result = await action(formData);

          if (result?.error) {
            notify({ severity: "error", text: result.error });
            return;
          }

          if (result?.message) {
            notify({ severity: "success", text: result.message });
          }

          startTransition(() => onSuccess?.());
        } catch (error) {
          unstable_rethrow(error);
          notify({
            severity: "error",
            text: "Not saved. Check your connection and try again.",
          });
        }
      });
    },
    [notify],
  );

  return { isPending, run };
}
