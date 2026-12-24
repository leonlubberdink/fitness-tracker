import { notFound } from "next/navigation";

import { requireUser } from "@/features/auth/session";
import { getPlanByIdForUser, getPlansPageData } from "@/features/plans/queries";
import {
  getPlanWeekLongLabel,
  getPlanWorkoutScheduledDate,
  PLAN_STATUS_LABELS,
  PLAN_WEEKDAY_OPTIONS,
} from "@/features/plans/utils";
import { getOpenWorkoutSessionForUser } from "@/features/workouts/queries";
import { formatDateForDisplay, getTodayDateKey } from "@/lib/date";

import { NoPlanScreen, PlanScreen, type PlanListItem } from "./plan-screen";

type PlanViewProps = {
  /** Without an id the active plan is shown, or else the latest draft. */
  planId?: string;
};

export async function PlanView({ planId }: PlanViewProps) {
  const user = await requireUser();
  const [{ activePlan, draftPlans, pastPlans }, openSession] =
    await Promise.all([
      getPlansPageData(user.id, user.timeZone),
      getOpenWorkoutSessionForUser(user.id),
    ]);
  const plans: PlanListItem[] = [
    ...(activePlan ? [activePlan] : []),
    ...draftPlans,
    ...pastPlans,
  ].map((plan) => ({
    id: plan.id,
    name: plan.name,
    statusLabel: PLAN_STATUS_LABELS[plan.status],
  }));
  const shownPlanId = planId ?? activePlan?.id ?? draftPlans[0]?.id;

  if (!shownPlanId) {
    return <NoPlanScreen plans={plans} />;
  }

  const plan = await getPlanByIdForUser(user.id, shownPlanId, user.timeZone);

  if (!plan) {
    notFound();
  }

  const today = getTodayDateKey(plan.timeZone);
  const startDate = plan.status === "draft" ? null : plan.startDate;
  const isEditable = plan.status === "draft" || plan.status === "active";

  return (
    <PlanScreen
      key={plan.id}
      plans={plans}
      plan={{
        id: plan.id,
        name: plan.name,
        goal: plan.goal,
        status: plan.status,
        statusLabel: PLAN_STATUS_LABELS[plan.status],
        durationWeeks: plan.durationWeeks,
        initialWeek: plan.currentWeekNumber,
        completedCount: plan.progress.completed,
        totalCount: plan.progress.total,
        weeks: plan.weeks.map((week) => ({
          number: week.weekNumber,
          days: PLAN_WEEKDAY_OPTIONS.map(({ value, label }) => {
            const date = startDate
              ? getPlanWorkoutScheduledDate(startDate, week.weekNumber, value)
              : null;
            const workout = week.workouts.find(
              (item) => item.weekday === value,
            );

            return {
              weekday: value,
              shortLabel: date
                ? `${label} ${formatDateForDisplay(date, plan.timeZone, { day: "numeric" })}`
                : label,
              longLabel: date
                ? formatDateForDisplay(date, plan.timeZone, {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })
                : `${getPlanWeekLongLabel(value)}, week ${week.weekNumber}`,
              isToday: date === today,
              // Days before the start or before today cannot be planned.
              isOpen:
                isEditable &&
                (date === null ||
                  (date >= today && startDate !== null && date >= startDate)),
              workout: workout
                ? {
                    id: workout.id,
                    name: workout.templateName,
                    templateId: workout.workoutTemplateId,
                    state: workout.effectiveState,
                    canEdit: workout.canEdit,
                    canStart: workout.canStart,
                    canRestore:
                      plan.status === "active" &&
                      workout.persistedState === "skipped" &&
                      date !== null &&
                      date >= today,
                  }
                : null,
            };
          }),
        })),
      }}
      workouts={plan.templateOptions.map((template) => ({
        id: template.id,
        name: template.name,
        isReady: template.isReadyToStart,
      }))}
      today={today}
      openWorkoutHref={openSession ? `/workouts/${openSession.id}` : null}
    />
  );
}
