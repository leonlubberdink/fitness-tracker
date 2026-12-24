"use server";

import { openSessionPredicate } from "@/features/workouts/predicates";

import { randomUUID } from "node:crypto";

import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db/client";
import {
  exercises,
  workoutExerciseEntries,
  workoutSessions,
  workoutTemplateExercises,
  workoutTemplates,
} from "@/db/schema";
import { requireUser } from "@/features/auth/session";
import { failAction, runAction, type ActionResult } from "@/lib/action-result";

import {
  formatExerciseCategories,
  normalizeExerciseCategories,
} from "./categories";
import {
  createExerciseSchema,
  deleteExerciseSchema,
  updateExerciseSchema,
} from "./validation";

function getStringValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function getExerciseFormValues(formData: FormData) {
  return {
    name: getStringValue(formData, "name"),
    category: getStringValue(formData, "category"),
    defaultUnit: getStringValue(formData, "defaultUnit") || "kg",
  };
}

export async function createExerciseAction(
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const rawValues = getExerciseFormValues(formData);

    const parsedInput = createExerciseSchema.safeParse(rawValues);

    if (!parsedInput.success) {
      failAction(parsedInput.error.issues[0].message);
    }

    const { name, category, defaultUnit } = parsedInput.data;
    const categories = normalizeExerciseCategories(category);
    const formattedCategory = formatExerciseCategories(categories);

    const [existingExercise] = await db
      .select({
        id: exercises.id,
      })
      .from(exercises)
      .where(
        sql`"user_id" = ${user.id} and lower(${exercises.name}) = ${name.toLowerCase()}`,
      )
      .limit(1);

    if (existingExercise) {
      failAction("An exercise with that name already exists.");
    }

    await db.insert(exercises).values({
      id: randomUUID(),
      userId: user.id,
      name,
      category: formattedCategory,
      defaultUnit,
    });

    revalidatePath("/exercises");

    return `Created ${name}.`;
  });
}

export async function updateExerciseAction(
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const rawValues = {
      exerciseId: getStringValue(formData, "exerciseId"),
      ...getExerciseFormValues(formData),
    };
    const parsedInput = updateExerciseSchema.safeParse(rawValues);

    if (!parsedInput.success) {
      failAction(parsedInput.error.issues[0].message);
    }

    const { exerciseId, name, category, defaultUnit } = parsedInput.data;
    const categories = normalizeExerciseCategories(category);
    const formattedCategory = formatExerciseCategories(categories);

    const [exercise] = await db
      .select({
        id: exercises.id,
      })
      .from(exercises)
      .where(and(eq(exercises.id, exerciseId), eq(exercises.userId, user.id)))
      .limit(1);

    if (!exercise) {
      failAction("This exercise no longer exists.");
    }

    const [existingExercise] = await db
      .select({
        id: exercises.id,
      })
      .from(exercises)
      .where(
        and(
          eq(exercises.userId, user.id),
          ne(exercises.id, exerciseId),
          sql`lower(${exercises.name}) = ${name.toLowerCase()}`,
        ),
      )
      .limit(1);

    if (existingExercise) {
      failAction("An exercise with that name already exists.");
    }

    await db
      .update(exercises)
      .set({
        name,
        category: formattedCategory,
        defaultUnit,
      })
      .where(and(eq(exercises.id, exerciseId), eq(exercises.userId, user.id)));

    revalidatePath("/exercises");
    revalidatePath("/workouts");

    return `Updated ${name}.`;
  });
}

export async function deleteExerciseAction(
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const parsedInput = deleteExerciseSchema.safeParse({
      exerciseId: getStringValue(formData, "exerciseId"),
    });

    if (!parsedInput.success) {
      failAction("Choose a valid exercise to delete.");
    }

    const { exerciseId } = parsedInput.data;

    const [exercise] = await db
      .select({
        id: exercises.id,
        name: exercises.name,
      })
      .from(exercises)
      .where(and(eq(exercises.id, exerciseId), eq(exercises.userId, user.id)))
      .limit(1);

    if (!exercise) {
      failAction("This exercise no longer exists.");
    }

    const [openWorkoutReference] = await db
      .select({
        sessionId: workoutSessions.id,
      })
      .from(workoutExerciseEntries)
      .innerJoin(
        workoutSessions,
        eq(workoutExerciseEntries.workoutSessionId, workoutSessions.id),
      )
      .where(
        and(
          eq(workoutExerciseEntries.exerciseId, exercise.id),
          eq(workoutSessions.userId, user.id),
          openSessionPredicate(),
        ),
      )
      .limit(1);

    if (openWorkoutReference) {
      failAction(
        `${exercise.name} is part of your current workout. Remove it there first.`,
      );
    }

    const [templateReference] = await db
      .select({
        name: workoutTemplates.name,
      })
      .from(workoutTemplateExercises)
      .innerJoin(
        workoutTemplates,
        eq(workoutTemplateExercises.workoutTemplateId, workoutTemplates.id),
      )
      .where(
        and(
          eq(workoutTemplateExercises.exerciseId, exercise.id),
          eq(workoutTemplates.userId, user.id),
        ),
      )
      .limit(1);

    if (templateReference) {
      failAction(
        `${exercise.name} is used in ${templateReference.name}. Remove it there first.`,
      );
    }

    await db
      .delete(exercises)
      .where(and(eq(exercises.id, exercise.id), eq(exercises.userId, user.id)));

    revalidatePath("/exercises");
    revalidatePath("/statistics");

    return `Deleted ${exercise.name}.`;
  });
}
