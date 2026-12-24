import { logoutAction } from "@/features/auth/actions";
import { requireUser } from "@/features/auth/session";
import { startPlannedWorkoutAction } from "@/features/plans/actions";
import { getPlansPageData } from "@/features/plans/queries";
import { getPlanWeekLongLabel } from "@/features/plans/utils";
import {
  getWorkoutPreview,
  getWorkoutTemplatesForUser,
} from "@/features/workout-templates/queries";
import {
  getOpenWorkoutSessionForUser,
  getWorkoutSessionForLogging,
} from "@/features/workouts/queries";
import { formatLoad, getPlannedSetCount } from "@/features/workouts/set-format";
import {
  formatDateForDisplay,
  formatInstantForDisplay,
  getTodayDateKey,
} from "@/lib/date";

import {
  TodayScreen,
  type TodayScreenProps,
  type TodayWeekDay,
} from "./today-screen";

type ActivePlan = NonNullable<
  Awaited<ReturnType<typeof getPlansPageData>>["activePlan"]
>;
type PlanWorkout = ActivePlan["weeks"][number]["workouts"][number];
type OpenSession = NonNullable<
  Awaited<ReturnType<typeof getWorkoutSessionForLogging>>
>;
type ExercisePreview = Awaited<ReturnType<typeof getWorkoutPreview>>[number];
type TodayContent = Pick<TodayScreenProps, "hero" | "exercises" | "links">;

const RESOLVED_TODAY: Partial<Record<PlanWorkout["effectiveState"], string>> = {
  completed: "Done for today",
  partial: "Partly done today",
  aborted: "Stopped early today",
  skipped: "Skipped today",
};

function count(value: number, noun: string) {
  return `${value} ${noun}${value === 1 ? "" : "s"}`;
}

function toExerciseRow(exercise: ExercisePreview) {
  return {
    id: exercise.id,
    name: exercise.name,
    target: exercise.setsReps?.replace(/\s*[x*]\s*/i, " × ") ?? "",
    weight:
      exercise.lastWeight === null
        ? ""
        : formatLoad(exercise.unit, exercise.lastWeight),
  };
}

function describeSize(exercises: ExercisePreview[]) {
  const sets = exercises.reduce(
    (total, exercise) => total + (getPlannedSetCount(exercise.setsReps) ?? 0),
    0,
  );

  return [
    count(exercises.length, "exercise"),
    sets > 0 ? count(sets, "set") : null,
  ]
    .filter(Boolean)
    .join(", ");
}

function getWeekDayState(workout: PlanWorkout): TodayWeekDay["state"] {
  switch (workout.effectiveState) {
    case "completed":
    case "partial":
      return "done";
    case "missed":
    case "skipped":
    case "aborted":
      return "missed";
    case "today":
      return "today";
    default:
      return "planned";
  }
}

/** "Saturday" this week, "Monday 28 December" after that. */
function describeDay(workout: PlanWorkout, plan: ActivePlan) {
  const isThisWeek = workout.weekNumber === plan.currentWeekNumber;

  return workout.scheduledDate
    ? formatDateForDisplay(workout.scheduledDate, plan.timeZone, {
        weekday: "long",
        ...(isThisWeek ? {} : { day: "numeric", month: "long" }),
      })
    : workout.weekdayLabel;
}

function buildWeek(plan: ActivePlan): TodayScreenProps["week"] {
  const workouts = plan.weeks[plan.currentWeekNumber - 1]?.workouts ?? [];

  return {
    label: `Week ${plan.currentWeekNumber} of ${plan.durationWeeks}`,
    planHref: `/plans/${plan.id}`,
    days: [1, 2, 3, 4, 5, 6, 7].map((weekday) => {
      const workout = workouts.find((item) => item.weekday === weekday);

      return {
        name: getPlanWeekLongLabel(weekday),
        workoutName: workout?.templateName ?? null,
        state: workout ? getWeekDayState(workout) : "none",
      };
    }),
  };
}

function buildOpenWorkout(
  session: OpenSession,
  timeZone: string,
): TodayContent {
  const current =
    session.entries.find(
      (entry) => entry.sortOrder === session.activeEntrySortOrder,
    ) ?? session.entries.at(-1);
  const plannedSets = getPlannedSetCount(current?.setsRepsSnapshot ?? null);
  const startedAt = formatInstantForDisplay(session.startedAt, timeZone, {
    timeStyle: "short",
  });
  const nextSet = (current?.sets.length ?? 0) + 1;

  return {
    hero: {
      title: session.workoutTemplateName ?? "Workout",
      lines: [
        `Started ${startedAt}`,
        ...(current
          ? [
              plannedSets && nextSet <= plannedSets
                ? `${current.exerciseNameSnapshot}, set ${nextSet} of ${plannedSets}`
                : current.exerciseNameSnapshot,
            ]
          : []),
      ],
      action: {
        kind: "link",
        href: `/workouts/${session.id}`,
        label: "Continue",
        isPrimary: true,
      },
    },
    exercises: session.entries.map((entry) =>
      toExerciseRow({
        id: entry.id,
        name: entry.exerciseNameSnapshot,
        setsReps: entry.setsRepsSnapshot,
        unit: entry.unitSnapshot,
        lastWeight:
          (entry.sets.at(-1) ?? entry.previousSets[0])?.weight ?? null,
      }),
    ),
    links: [],
  };
}

async function buildPlanDay(
  userId: string,
  plan: ActivePlan,
): Promise<TodayContent> {
  const { todayWorkout, nextWorkout } = plan;

  if (todayWorkout?.canStart) {
    const exercises = await getWorkoutPreview(
      userId,
      todayWorkout.workoutTemplateId,
    );

    return {
      hero: {
        title: todayWorkout.templateName,
        lines: [describeSize(exercises)],
        action: {
          kind: "start",
          planId: plan.id,
          planWorkoutId: todayWorkout.id,
        },
      },
      exercises: exercises.map(toExerciseRow),
      links: [],
    };
  }

  const nextLine = nextWorkout
    ? `Next: ${nextWorkout.templateName}, ${describeDay(nextWorkout, plan)}`
    : "No workouts left in this plan";
  const resolvedLine = todayWorkout
    ? RESOLVED_TODAY[todayWorkout.effectiveState]
    : undefined;

  return {
    hero: {
      title:
        todayWorkout && resolvedLine ? todayWorkout.templateName : "Rest day",
      lines: [...(resolvedLine ? [resolvedLine] : []), nextLine],
      action: {
        kind: "link",
        href: "/workouts",
        label: "Do another workout",
        isPrimary: false,
      },
    },
    exercises: [],
    links: [],
  };
}

async function buildWithoutPlan(userId: string): Promise<TodayContent> {
  const templates = await getWorkoutTemplatesForUser(userId);

  if (templates.length === 0) {
    return {
      hero: {
        title: "Welcome",
        lines: ["Add your exercises, then build a workout with them."],
        action: {
          kind: "link",
          href: "/exercises",
          label: "Add exercises",
          isPrimary: true,
        },
      },
      exercises: [],
      links: [
        {
          id: "workouts",
          label: "Build a workout",
          detail: "",
          href: "/workouts",
        },
        { id: "plans", label: "Plan your weeks", detail: "", href: "/plans" },
      ],
    };
  }

  return {
    hero: {
      title: "Pick a workout",
      lines: ["Or make a plan, and it shows up here on the right day."],
      action: {
        kind: "link",
        href: "/plans",
        label: "Make a plan",
        isPrimary: false,
      },
    },
    exercises: [],
    links: templates.map((template) => ({
      id: template.id,
      label: template.name,
      detail: count(template.exerciseCount, "exercise"),
      href: `/workouts/templates/${template.id}`,
    })),
  };
}

export default async function TodayPage() {
  const user = await requireUser();
  const [{ activePlan }, openSession] = await Promise.all([
    getPlansPageData(user.id, user.timeZone),
    getOpenWorkoutSessionForUser(user.id),
  ]);
  const session = openSession
    ? await getWorkoutSessionForLogging(user.id, openSession.id)
    : null;
  const content = session
    ? buildOpenWorkout(session, user.timeZone)
    : activePlan
      ? await buildPlanDay(user.id, activePlan)
      : await buildWithoutPlan(user.id);
  const today = getTodayDateKey(user.timeZone);

  return (
    <TodayScreen
      {...content}
      weekday={formatDateForDisplay(today, user.timeZone, { weekday: "long" })}
      date={formatDateForDisplay(today, user.timeZone, {
        day: "numeric",
        month: "long",
      })}
      email={user.email}
      bodyweightKg={user.currentBodyweightKg}
      week={activePlan ? buildWeek(activePlan) : null}
      startAction={startPlannedWorkoutAction}
      logoutAction={logoutAction}
    />
  );
}
