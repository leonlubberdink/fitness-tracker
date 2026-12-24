"use server";

import { openSessionPredicate } from "@/features/workouts/predicates";

import { randomUUID } from "node:crypto";

import { and, asc, desc, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db/client";
import {
  exercises,
  planWorkouts,
  plans,
  users,
  workoutSessions,
  workoutTemplateExercises,
  workoutTemplates,
} from "@/db/schema";
import { requireUser } from "@/features/auth/session";
import { formatStoredExerciseCategories } from "@/features/exercises/categories";
import { hasIncompleteExercisePrescriptions } from "@/features/workout-prescriptions";
import { failAction, runAction, type ActionResult } from "@/lib/action-result";
import { coerceTimeZone, getTodayDateKey } from "@/lib/date";
import { parseOptionalBodyweightKg } from "@/features/workouts/bodyweight";
import { createWorkoutSessionWithEntries } from "@/features/workouts/session-creation";

import { syncPlanCompletionState } from "./core";
import {
  createPlanSchema,
  planIdSchema,
  planWorkoutMutationSchema,
  startPlanSchema,
  updatePlanDetailsSchema,
  updateTimeZoneSchema,
  upsertPlanWorkoutSchema,
} from "./validation";
import {
  getWeekOneCutoffWeekday,
  getPlanWorkoutScheduledDate,
  isPlanWorkoutEditable,
} from "./utils";

function getStringValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function getValidationMessage(error: { issues?: Array<{ message: string }> }) {
  return error.issues?.[0]?.message ?? "Invalid input.";
}

function getOptionalWeekNumber(
  formData: FormData,
  key: string,
  maxWeekNumber?: number,
) {
  const rawValue = getStringValue(formData, key);

  if (!rawValue) {
    return undefined;
  }

  const parsedValue = Number.parseInt(rawValue, 10);

  if (!Number.isInteger(parsedValue) || parsedValue < 1) {
    return undefined;
  }

  if (maxWeekNumber && parsedValue > maxWeekNumber) {
    return undefined;
  }

  return parsedValue;
}

function redirectWithMessage(path: string, message: string): never {
  redirect(`${path}?${new URLSearchParams({ success: message })}`);
}

async function requirePlanRecord(userId: string, planId: string) {
  const [plan] = await db
    .select({
      durationWeeks: plans.durationWeeks,
      goal: plans.goal,
      id: plans.id,
      name: plans.name,
      startDate: plans.startDate,
      status: plans.status,
      userId: plans.userId,
    })
    .from(plans)
    .where(and(eq(plans.id, planId), eq(plans.userId, userId)))
    .limit(1);

  return plan ?? null;
}

async function requirePlanWorkoutRecord(planId: string, planWorkoutId: string) {
  const [planWorkout] = await db
    .select({
      id: planWorkouts.id,
      linkedWorkoutSessionId: planWorkouts.linkedWorkoutSessionId,
      planId: planWorkouts.planId,
      state: planWorkouts.state,
      weekNumber: planWorkouts.weekNumber,
      weekday: planWorkouts.weekday,
      workoutTemplateId: planWorkouts.workoutTemplateId,
    })
    .from(planWorkouts)
    .where(
      and(eq(planWorkouts.id, planWorkoutId), eq(planWorkouts.planId, planId)),
    )
    .limit(1);

  return planWorkout ?? null;
}

async function requireTemplateRecord(userId: string, templateId: string) {
  const [template] = await db
    .select({
      id: workoutTemplates.id,
      name: workoutTemplates.name,
    })
    .from(workoutTemplates)
    .where(
      and(
        eq(workoutTemplates.id, templateId),
        eq(workoutTemplates.userId, userId),
      ),
    )
    .limit(1);

  return template ?? null;
}

async function getActivePlanForUser(userId: string, exceptPlanId?: string) {
  const conditions = [eq(plans.userId, userId), eq(plans.status, "active")];
  const filteredConditions = exceptPlanId
    ? [...conditions, ne(plans.id, exceptPlanId)]
    : conditions;

  const [plan] = await db
    .select({
      id: plans.id,
    })
    .from(plans)
    .where(and(...filteredConditions))
    .limit(1);

  return plan ?? null;
}

export async function updateUserTimeZoneAction(timeZoneValue: string) {
  const user = await requireUser();
  const parsedInput = updateTimeZoneSchema.safeParse({
    timeZone: timeZoneValue,
  });

  if (!parsedInput.success) {
    return;
  }

  const nextTimeZone = coerceTimeZone(parsedInput.data.timeZone);

  if (nextTimeZone === user.timeZone) {
    return;
  }

  await db
    .update(users)
    .set({
      timeZone: nextTimeZone,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  revalidatePath("/", "layout");
}

export async function createPlanAction(
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const parsedInput = createPlanSchema.safeParse({
      durationWeeks: getStringValue(formData, "durationWeeks"),
      goal: getStringValue(formData, "goal"),
      name: getStringValue(formData, "name"),
    });

    if (!parsedInput.success) {
      failAction(getValidationMessage(parsedInput.error));
    }

    const [plan] = await db
      .insert(plans)
      .values({
        durationWeeks: parsedInput.data.durationWeeks,
        goal: parsedInput.data.goal,
        id: randomUUID(),
        name: parsedInput.data.name,
        userId: user.id,
      })
      .returning({
        id: plans.id,
      });

    revalidatePath("/plans");
    redirectWithMessage(
      `/plans/${plan.id}`,
      "Plan created. Tap a day to add a workout.",
    );
  });
}

export async function updatePlanDetailsAction(
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const parsedInput = updatePlanDetailsSchema.safeParse({
      durationWeeks: getStringValue(formData, "durationWeeks"),
      goal: getStringValue(formData, "goal"),
      name: getStringValue(formData, "name"),
      planId: getStringValue(formData, "planId"),
    });

    if (!parsedInput.success) {
      failAction(getValidationMessage(parsedInput.error));
    }

    const plan = await requirePlanRecord(user.id, parsedInput.data.planId);

    if (!plan) {
      failAction("Plan no longer exists.");
    }

    if (plan.status === "completed" || plan.status === "archived") {
      failAction("This plan is read-only.");
    }

    const highestWeek = await db
      .select({
        weekNumber: planWorkouts.weekNumber,
      })
      .from(planWorkouts)
      .where(eq(planWorkouts.planId, plan.id))
      .orderBy(desc(planWorkouts.weekNumber))
      .limit(1);

    if ((highestWeek[0]?.weekNumber ?? 0) > parsedInput.data.durationWeeks) {
      failAction(
        "Remove workouts from the later weeks before shortening this plan.",
      );
    }

    await db
      .update(plans)
      .set({
        durationWeeks: parsedInput.data.durationWeeks,
        goal: parsedInput.data.goal,
        name: parsedInput.data.name,
        updatedAt: new Date(),
      })
      .where(eq(plans.id, plan.id));

    revalidatePath("/plans");
    revalidatePath(`/plans/${plan.id}`);
    return "Plan saved.";
  });
}

export async function deletePlanAction(
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const parsedInput = planIdSchema.safeParse({
      planId: getStringValue(formData, "planId"),
    });

    if (!parsedInput.success) {
      failAction(getValidationMessage(parsedInput.error));
    }

    const plan = await requirePlanRecord(user.id, parsedInput.data.planId);

    if (!plan) {
      failAction("Plan no longer exists.");
    }

    if (plan.status !== "draft") {
      failAction("Only draft plans can be deleted.");
    }

    await db.delete(plans).where(eq(plans.id, plan.id));

    revalidatePath("/plans");
    redirectWithMessage("/plans", `Deleted ${plan.name}.`);
  });
}

export async function duplicatePlanAction(
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const parsedInput = planIdSchema.safeParse({
      planId: getStringValue(formData, "planId"),
    });

    if (!parsedInput.success) {
      failAction(getValidationMessage(parsedInput.error));
    }

    const plan = await requirePlanRecord(user.id, parsedInput.data.planId);

    if (!plan) {
      failAction("Plan no longer exists.");
    }

    const workouts = await db
      .select({
        weekNumber: planWorkouts.weekNumber,
        weekday: planWorkouts.weekday,
        workoutTemplateId: planWorkouts.workoutTemplateId,
      })
      .from(planWorkouts)
      .where(eq(planWorkouts.planId, plan.id))
      .orderBy(asc(planWorkouts.weekNumber), asc(planWorkouts.weekday));

    const nextPlanId = randomUUID();

    await db.transaction(async (tx) => {
      await tx.insert(plans).values({
        durationWeeks: plan.durationWeeks,
        goal: plan.goal,
        id: nextPlanId,
        name: `${plan.name} copy`,
        userId: user.id,
      });

      if (workouts.length > 0) {
        await tx.insert(planWorkouts).values(
          workouts.map((workout) => ({
            id: randomUUID(),
            planId: nextPlanId,
            weekNumber: workout.weekNumber,
            weekday: workout.weekday,
            workoutTemplateId: workout.workoutTemplateId,
          })),
        );
      }
    });

    revalidatePath("/plans");
    redirectWithMessage(`/plans/${nextPlanId}`, "Copied as a new draft.");
  });
}

export async function upsertPlanWorkoutAction(
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const parsedInput = upsertPlanWorkoutSchema.safeParse({
      existingPlanWorkoutId: getStringValue(formData, "existingPlanWorkoutId"),
      planId: getStringValue(formData, "planId"),
      weekNumber: getStringValue(formData, "weekNumber"),
      weekday: getStringValue(formData, "weekday"),
      workoutTemplateId: getStringValue(formData, "workoutTemplateId"),
    });

    if (!parsedInput.success) {
      failAction(getValidationMessage(parsedInput.error));
    }

    const plan = await requirePlanRecord(user.id, parsedInput.data.planId);

    if (!plan) {
      failAction("Plan no longer exists.");
    }

    if (plan.status === "completed" || plan.status === "archived") {
      failAction("This plan is read-only.");
    }

    if (parsedInput.data.weekNumber > plan.durationWeeks) {
      failAction("Choose a week inside this plan.");
    }

    const template = await requireTemplateRecord(
      user.id,
      parsedInput.data.workoutTemplateId,
    );

    if (!template) {
      failAction("That workout no longer exists.");
    }

    const conflictConditions = [
      eq(planWorkouts.planId, plan.id),
      eq(planWorkouts.weekNumber, parsedInput.data.weekNumber),
      eq(planWorkouts.weekday, parsedInput.data.weekday),
    ];
    const scopedConflictConditions = parsedInput.data.existingPlanWorkoutId
      ? [
          ...conflictConditions,
          ne(planWorkouts.id, parsedInput.data.existingPlanWorkoutId),
        ]
      : conflictConditions;
    const conflictingWorkout = await db
      .select({
        id: planWorkouts.id,
      })
      .from(planWorkouts)
      .where(and(...scopedConflictConditions))
      .limit(1);

    if (conflictingWorkout[0]) {
      failAction("That day already has a workout. Pick another slot.");
    }

    const todayDateKey = getTodayDateKey(user.timeZone);

    if (plan.status === "active" && plan.startDate) {
      const startDate = plan.startDate;
      const scheduledDate = getPlanWorkoutScheduledDate(
        startDate,
        parsedInput.data.weekNumber,
        parsedInput.data.weekday,
      );

      if (scheduledDate < todayDateKey) {
        failAction("Past plan days cannot be changed.");
      }
    }

    if (parsedInput.data.existingPlanWorkoutId) {
      const existingWorkout = await requirePlanWorkoutRecord(
        plan.id,
        parsedInput.data.existingPlanWorkoutId,
      );

      if (!existingWorkout) {
        failAction("Planned workout no longer exists.");
      }

      if (plan.status === "active" && plan.startDate) {
        const startDate = plan.startDate;
        const existingScheduledDate = getPlanWorkoutScheduledDate(
          startDate,
          existingWorkout.weekNumber,
          existingWorkout.weekday,
        );

        if (
          !isPlanWorkoutEditable(
            existingWorkout.state,
            existingScheduledDate,
            todayDateKey,
          )
        ) {
          failAction("That workout can no longer be changed.");
        }
      }

      await db
        .update(planWorkouts)
        .set({
          updatedAt: new Date(),
          weekNumber: parsedInput.data.weekNumber,
          weekday: parsedInput.data.weekday,
          workoutTemplateId: parsedInput.data.workoutTemplateId,
        })
        .where(eq(planWorkouts.id, existingWorkout.id));

      revalidatePath("/plans");
      revalidatePath(`/plans/${plan.id}`);
      return;
    }

    await db.insert(planWorkouts).values({
      id: randomUUID(),
      planId: plan.id,
      weekNumber: parsedInput.data.weekNumber,
      weekday: parsedInput.data.weekday,
      workoutTemplateId: parsedInput.data.workoutTemplateId,
    });

    revalidatePath("/plans");
    revalidatePath(`/plans/${plan.id}`);
  });
}

export async function copyPreviousPlanWeekAction(
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const planId = getStringValue(formData, "planId");
    const parsedPlan = planIdSchema.safeParse({ planId });

    if (!parsedPlan.success) {
      failAction(getValidationMessage(parsedPlan.error));
    }

    const plan = await requirePlanRecord(user.id, parsedPlan.data.planId);
    const targetWeekNumber = getOptionalWeekNumber(
      formData,
      "targetWeekNumber",
      plan?.durationWeeks,
    );

    if (!plan) {
      failAction("Plan no longer exists.");
    }

    if (plan.status === "completed" || plan.status === "archived") {
      failAction("This plan is read-only.");
    }

    if (!targetWeekNumber || targetWeekNumber <= 1) {
      failAction("Choose a valid target week.");
    }

    const sourceWeekNumber = targetWeekNumber - 1;
    const [sourceWorkouts, targetWorkouts] = await Promise.all([
      db
        .select({
          weekday: planWorkouts.weekday,
          workoutTemplateId: planWorkouts.workoutTemplateId,
        })
        .from(planWorkouts)
        .where(
          and(
            eq(planWorkouts.planId, plan.id),
            eq(planWorkouts.weekNumber, sourceWeekNumber),
          ),
        )
        .orderBy(asc(planWorkouts.weekday)),
      db
        .select({
          id: planWorkouts.id,
        })
        .from(planWorkouts)
        .where(
          and(
            eq(planWorkouts.planId, plan.id),
            eq(planWorkouts.weekNumber, targetWeekNumber),
          ),
        )
        .limit(1),
    ]);

    if (sourceWorkouts.length === 0) {
      failAction(`Week ${sourceWeekNumber} has no workouts to copy.`);
    }

    if (targetWorkouts.length > 0) {
      failAction(
        `Clear week ${targetWeekNumber} before copying another week into it.`,
      );
    }

    if (plan.status === "active" && plan.startDate) {
      const todayDateKey = getTodayDateKey(user.timeZone);

      for (const workout of sourceWorkouts) {
        const scheduledDate = getPlanWorkoutScheduledDate(
          plan.startDate,
          targetWeekNumber,
          workout.weekday,
        );

        if (scheduledDate < todayDateKey) {
          failAction(
            "This week already includes past days. Copy a later week or add only the remaining days.",
          );
        }
      }
    }

    await db.insert(planWorkouts).values(
      sourceWorkouts.map((workout) => ({
        id: randomUUID(),
        planId: plan.id,
        weekNumber: targetWeekNumber,
        weekday: workout.weekday,
        workoutTemplateId: workout.workoutTemplateId,
      })),
    );

    revalidatePath("/plans");
    revalidatePath(`/plans/${plan.id}`);
  });
}

export async function removePlanWorkoutAction(
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const parsedInput = planWorkoutMutationSchema.safeParse({
      planId: getStringValue(formData, "planId"),
      planWorkoutId: getStringValue(formData, "planWorkoutId"),
    });

    if (!parsedInput.success) {
      failAction(getValidationMessage(parsedInput.error));
    }

    const plan = await requirePlanRecord(user.id, parsedInput.data.planId);

    if (!plan) {
      failAction("Plan no longer exists.");
    }

    const planWorkout = await requirePlanWorkoutRecord(
      plan.id,
      parsedInput.data.planWorkoutId,
    );

    if (!planWorkout) {
      failAction("Planned workout no longer exists.");
    }

    if (plan.status === "completed" || plan.status === "archived") {
      failAction("This plan is read-only.");
    }

    if (plan.status === "active" && plan.startDate) {
      const startDate = plan.startDate;
      const todayDateKey = getTodayDateKey(user.timeZone);
      const scheduledDate = getPlanWorkoutScheduledDate(
        startDate,
        planWorkout.weekNumber,
        planWorkout.weekday,
      );

      if (
        !isPlanWorkoutEditable(planWorkout.state, scheduledDate, todayDateKey)
      ) {
        failAction("That workout can no longer be removed.");
      }
    }

    await db.delete(planWorkouts).where(eq(planWorkouts.id, planWorkout.id));

    revalidatePath("/plans");
    revalidatePath(`/plans/${plan.id}`);
  });
}

export async function startPlanAction(
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const parsedInput = startPlanSchema.safeParse({
      planId: getStringValue(formData, "planId"),
      startDate: getStringValue(formData, "startDate"),
    });

    if (!parsedInput.success) {
      failAction(getValidationMessage(parsedInput.error));
    }

    const plan = await requirePlanRecord(user.id, parsedInput.data.planId);

    if (!plan) {
      failAction("Plan no longer exists.");
    }

    if (plan.status !== "draft") {
      failAction("Only draft plans can be started.");
    }

    const activePlan = await getActivePlanForUser(user.id, plan.id);

    if (activePlan) {
      failAction(
        "Finish or archive your current active plan before starting another one.",
      );
    }

    const workouts = await db
      .select({
        id: planWorkouts.id,
        weekNumber: planWorkouts.weekNumber,
        weekday: planWorkouts.weekday,
      })
      .from(planWorkouts)
      .where(eq(planWorkouts.planId, plan.id))
      .orderBy(asc(planWorkouts.weekNumber), asc(planWorkouts.weekday));

    if (workouts.length === 0) {
      failAction("Add at least one workout before starting this plan.");
    }

    const cutoffWeekday = getWeekOneCutoffWeekday(parsedInput.data.startDate);
    const weekOneWorkoutIdsToDelete = workouts
      .filter(
        (workout) =>
          workout.weekNumber === 1 && workout.weekday < cutoffWeekday,
      )
      .map((workout) => workout.id);

    if (weekOneWorkoutIdsToDelete.length === workouts.length) {
      failAction(
        "This start date would remove every scheduled workout in week one. Add a later week or choose an earlier start date.",
      );
    }

    await db.transaction(async (tx) => {
      if (weekOneWorkoutIdsToDelete.length > 0) {
        for (const planWorkoutId of weekOneWorkoutIdsToDelete) {
          await tx
            .delete(planWorkouts)
            .where(eq(planWorkouts.id, planWorkoutId));
        }
      }

      await tx
        .update(plans)
        .set({
          archivedAt: null,
          completedAt: null,
          startDate: parsedInput.data.startDate,
          startedAt: new Date(),
          status: "active",
          updatedAt: new Date(),
        })
        .where(eq(plans.id, plan.id));
    });

    revalidatePath("/");
    revalidatePath("/plans");
    revalidatePath(`/plans/${plan.id}`);
    return "Plan started.";
  });
}

export async function archivePlanAction(
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const parsedInput = planIdSchema.safeParse({
      planId: getStringValue(formData, "planId"),
    });

    if (!parsedInput.success) {
      failAction(getValidationMessage(parsedInput.error));
    }

    const plan = await requirePlanRecord(user.id, parsedInput.data.planId);

    if (!plan) {
      failAction("Plan no longer exists.");
    }

    if (plan.status !== "active" && plan.status !== "completed") {
      failAction("Only active or completed plans can be archived.");
    }

    await db
      .update(plans)
      .set({
        archivedAt: new Date(),
        status: "archived",
        updatedAt: new Date(),
      })
      .where(eq(plans.id, plan.id));

    revalidatePath("/");
    revalidatePath("/plans");
    revalidatePath(`/plans/${plan.id}`);
    redirectWithMessage("/plans", `${plan.name} was archived.`);
  });
}

export async function skipPlanWorkoutAction(
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const parsedInput = planWorkoutMutationSchema.safeParse({
      planId: getStringValue(formData, "planId"),
      planWorkoutId: getStringValue(formData, "planWorkoutId"),
    });

    if (!parsedInput.success) {
      failAction(getValidationMessage(parsedInput.error));
    }

    const plan = await requirePlanRecord(user.id, parsedInput.data.planId);

    if (!plan || plan.status !== "active" || !plan.startDate) {
      failAction("Active plan no longer exists.");
    }

    const startDate = plan.startDate;

    const planWorkout = await requirePlanWorkoutRecord(
      plan.id,
      parsedInput.data.planWorkoutId,
    );

    if (!planWorkout) {
      failAction("Planned workout no longer exists.");
    }

    const todayDateKey = getTodayDateKey(user.timeZone);
    const scheduledDate = getPlanWorkoutScheduledDate(
      startDate,
      planWorkout.weekNumber,
      planWorkout.weekday,
    );

    if (
      !isPlanWorkoutEditable(planWorkout.state, scheduledDate, todayDateKey)
    ) {
      failAction("That workout can no longer be skipped.");
    }

    const [openLinkedSession] = await db
      .select({ id: workoutSessions.id })
      .from(workoutSessions)
      .where(
        and(
          eq(workoutSessions.planWorkoutId, planWorkout.id),
          eq(workoutSessions.userId, user.id),
          openSessionPredicate(),
        ),
      )
      .limit(1);
    if (openLinkedSession)
      failAction(
        "End the current workout as skipped, partial or aborted from the workout screen.",
      );
    await db.transaction(async (tx) => {
      const prescription = await tx
        .select({
          id: workoutTemplateExercises.id,
          exercise_id: exercises.id,
          exercise_name_snapshot: exercises.name,
          exercise_category_snapshot: exercises.category,
          unit: exercises.defaultUnit,
          order: workoutTemplateExercises.sortOrder,
          sets_reps: workoutTemplateExercises.setsReps,
          rest_time: workoutTemplateExercises.restTime,
          notes: workoutTemplateExercises.notes,
        })
        .from(workoutTemplateExercises)
        .innerJoin(
          exercises,
          eq(workoutTemplateExercises.exerciseId, exercises.id),
        )
        .where(
          and(
            eq(
              workoutTemplateExercises.workoutTemplateId,
              planWorkout.workoutTemplateId,
            ),
            eq(exercises.userId, user.id),
          ),
        )
        .orderBy(asc(workoutTemplateExercises.sortOrder));
      await tx
        .update(planWorkouts)
        .set({
          linkedWorkoutSessionId: null,
          skippedAt: new Date(),
          state: "skipped",
          skippedPrescriptionSnapshot: prescription,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(planWorkouts.id, planWorkout.id),
            eq(planWorkouts.state, "planned"),
          ),
        );
    });

    await syncPlanCompletionState(db, {
      planId: plan.id,
      timeZone: user.timeZone,
    });

    revalidatePath("/");
    revalidatePath("/plans");
    revalidatePath(`/plans/${plan.id}`);
  });
}

export async function unskipPlanWorkoutAction(
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const parsedInput = planWorkoutMutationSchema.safeParse({
      planId: getStringValue(formData, "planId"),
      planWorkoutId: getStringValue(formData, "planWorkoutId"),
    });

    if (!parsedInput.success) {
      failAction(getValidationMessage(parsedInput.error));
    }

    const plan = await requirePlanRecord(user.id, parsedInput.data.planId);

    if (!plan || plan.status !== "active" || !plan.startDate) {
      failAction("Active plan no longer exists.");
    }

    const startDate = plan.startDate;

    const planWorkout = await requirePlanWorkoutRecord(
      plan.id,
      parsedInput.data.planWorkoutId,
    );

    if (!planWorkout) {
      failAction("Planned workout no longer exists.");
    }

    const todayDateKey = getTodayDateKey(user.timeZone);
    const scheduledDate = getPlanWorkoutScheduledDate(
      startDate,
      planWorkout.weekNumber,
      planWorkout.weekday,
    );

    if (planWorkout.state !== "skipped" || scheduledDate < todayDateKey) {
      failAction("That workout can no longer be restored.");
    }

    await db
      .update(planWorkouts)
      .set({
        skippedAt: null,
        state: "planned",
        updatedAt: new Date(),
      })
      .where(eq(planWorkouts.id, planWorkout.id));

    revalidatePath("/");
    revalidatePath("/plans");
    revalidatePath(`/plans/${plan.id}`);
  });
}

export async function startPlannedWorkoutAction(
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const parsedInput = planWorkoutMutationSchema.safeParse({
      planId: getStringValue(formData, "planId"),
      planWorkoutId: getStringValue(formData, "planWorkoutId"),
    });

    if (!parsedInput.success) {
      failAction(getValidationMessage(parsedInput.error));
    }

    const plan = await requirePlanRecord(user.id, parsedInput.data.planId);

    if (!plan || plan.status !== "active" || !plan.startDate) {
      failAction("Active plan no longer exists.");
    }

    const startDate = plan.startDate;

    const planWorkout = await requirePlanWorkoutRecord(
      plan.id,
      parsedInput.data.planWorkoutId,
    );

    if (!planWorkout) {
      failAction("Planned workout no longer exists.");
    }

    const todayDateKey = getTodayDateKey(user.timeZone);
    const scheduledDate = getPlanWorkoutScheduledDate(
      startDate,
      planWorkout.weekNumber,
      planWorkout.weekday,
    );

    if (scheduledDate !== todayDateKey || planWorkout.state !== "planned") {
      failAction("You can only start a planned workout on its scheduled day.");
    }

    const [existingOpenSession] = await db
      .select({
        id: workoutSessions.id,
      })
      .from(workoutSessions)
      .where(and(eq(workoutSessions.userId, user.id), openSessionPredicate()))
      .limit(1);

    if (existingOpenSession) {
      failAction(
        "Finish or resume your current workout before starting this plan day.",
      );
    }

    const templateExercises = await db
      .select({
        exerciseCategory: exercises.category,
        exerciseId: exercises.id,
        exerciseName: exercises.name,
        defaultUnit: exercises.defaultUnit,
        notes: workoutTemplateExercises.notes,
        restTime: workoutTemplateExercises.restTime,
        sortOrder: workoutTemplateExercises.sortOrder,
        setsReps: workoutTemplateExercises.setsReps,
      })
      .from(workoutTemplateExercises)
      .innerJoin(
        exercises,
        eq(workoutTemplateExercises.exerciseId, exercises.id),
      )
      .where(
        eq(
          workoutTemplateExercises.workoutTemplateId,
          planWorkout.workoutTemplateId,
        ),
      )
      .orderBy(asc(workoutTemplateExercises.sortOrder));

    if (templateExercises.length === 0) {
      failAction("This workout no longer has any exercises.");
    }

    if (hasIncompleteExercisePrescriptions(templateExercises)) {
      failAction(
        "Complete sets x reps and rest time for every exercise before starting this workout.",
      );
    }

    const bodyweightInput = parseOptionalBodyweightKg(
      getStringValue(formData, "bodyweightKg"),
    );

    if (!bodyweightInput.success) {
      failAction(getValidationMessage(bodyweightInput.error));
    }

    const bodyweightKg = bodyweightInput.data ?? user.currentBodyweightKg;

    const session = await createWorkoutSessionWithEntries({
      bodyweightKg,
      entries: templateExercises.map((exercise) => ({
        exerciseCategorySnapshot: formatStoredExerciseCategories(
          exercise.exerciseCategory,
        ),
        exerciseId: exercise.exerciseId,
        exerciseNameSnapshot: exercise.exerciseName,
        notesSnapshot: exercise.notes,
        restTimeSnapshot: exercise.restTime,
        sortOrder: exercise.sortOrder,
        setsRepsSnapshot: exercise.setsReps,
        unitSnapshot: exercise.defaultUnit,
      })),
      performedOn: todayDateKey,
      planId: plan.id,
      planWorkoutId: planWorkout.id,
      userId: user.id,
      workoutTemplateId: planWorkout.workoutTemplateId,
    });

    revalidatePath("/");
    revalidatePath("/plans");
    revalidatePath(`/plans/${plan.id}`);
    redirect(`/workouts/${session.sessionId}`);
  });
}
