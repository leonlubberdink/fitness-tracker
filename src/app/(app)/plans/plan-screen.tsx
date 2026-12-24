"use client";

import { useEffect, useRef, useState } from "react";

import AddRounded from "@mui/icons-material/AddRounded";
import ArchiveOutlined from "@mui/icons-material/ArchiveOutlined";
import CheckRounded from "@mui/icons-material/CheckRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import ContentCopyRounded from "@mui/icons-material/ContentCopyRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import EditOutlined from "@mui/icons-material/EditOutlined";
import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import MoreHorizRounded from "@mui/icons-material/MoreHorizRounded";
import RepeatRounded from "@mui/icons-material/RepeatRounded";
import ReplayRounded from "@mui/icons-material/ReplayRounded";
import SkipNextRounded from "@mui/icons-material/SkipNextRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { ConfirmSheet } from "@/components/app/ConfirmSheet";
import { MenuRow } from "@/components/app/MenuRow";
import NextLink from "@/components/app/NextLink";
import { cardSx, NightPage } from "@/components/app/NightPage";
import { useNotices } from "@/components/app/notices";
import { Sheet } from "@/components/app/Sheet";
import {
  useServerAction,
  type ServerAction,
} from "@/components/app/use-server-action";
import {
  archivePlanAction,
  copyPreviousPlanWeekAction,
  createPlanAction,
  deletePlanAction,
  duplicatePlanAction,
  removePlanWorkoutAction,
  skipPlanWorkoutAction,
  startPlanAction,
  startPlannedWorkoutAction,
  unskipPlanWorkoutAction,
  updatePlanDetailsAction,
  upsertPlanWorkoutAction,
} from "@/features/plans/actions";
import { night } from "@/nightTheme";

export type PlanListItem = { id: string; name: string; statusLabel: string };

export type PlanDayWorkout = {
  id: string;
  name: string;
  templateId: string;
  state:
    | "completed"
    | "missed"
    | "planned"
    | "skipped"
    | "today"
    | "upcoming"
    | "partial"
    | "aborted";
  canEdit: boolean;
  canStart: boolean;
  canRestore: boolean;
};

export type PlanDay = {
  weekday: number;
  /** "Sat 26", or "Sat" in a draft. */
  shortLabel: string;
  /** "Saturday 26 December". */
  longLabel: string;
  isToday: boolean;
  isOpen: boolean;
  workout: PlanDayWorkout | null;
};

export type PlanWeek = { number: number; days: PlanDay[] };

type PlanWorkoutOption = { id: string; name: string; isReady: boolean };

type PlanScreenProps = {
  plans: PlanListItem[];
  plan: {
    id: string;
    name: string;
    goal: string;
    status: "active" | "archived" | "completed" | "draft";
    statusLabel: string;
    durationWeeks: number;
    initialWeek: number;
    completedCount: number;
    totalCount: number;
    weeks: PlanWeek[];
  };
  workouts: PlanWorkoutOption[];
  today: string;
  openWorkoutHref: string | null;
};

type SheetName =
  | "plans"
  | "new"
  | "menu"
  | "details"
  | "start"
  | "delete"
  | "archive"
  | "add"
  | "edit";

const STATE_LABELS: Partial<Record<PlanDayWorkout["state"], string>> = {
  completed: "Done",
  partial: "Partly done",
  aborted: "Stopped",
  skipped: "Skipped",
  missed: "Missed",
};

export function PlanScreen({
  plans,
  plan,
  workouts,
  today,
  openWorkoutHref,
}: PlanScreenProps) {
  const { notify, bar } = useNotices();
  const { isPending, run } = useServerAction(notify);
  const [weekNumber, setWeekNumber] = useState(plan.initialWeek);
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [selectedDay, setSelectedDay] = useState<PlanDay | null>(null);
  const [startDate, setStartDate] = useState(today);
  const closeSheet = () => setSheet(null);

  const week = plan.weeks[weekNumber - 1] ?? plan.weeks[0];
  const previousWeek = plan.weeks[weekNumber - 2];
  const isEditable = plan.status === "draft" || plan.status === "active";
  const copyProblem = getCopyProblem(week, previousWeek);

  function openDay(day: PlanDay, name: SheetName) {
    setSelectedDay(day);
    setSheet(name);
  }

  function runForPlan(
    action: ServerAction,
    fields: Record<string, string> = {},
  ) {
    run(action, { planId: plan.id, ...fields }, { onSuccess: closeSheet });
  }

  return (
    <NightPage
      notices={bar}
      title={
        <ButtonBase
          type="button"
          aria-label={`${plan.name}, choose another plan`}
          onClick={() => setSheet("plans")}
          sx={{
            gap: 1,
            minHeight: 36,
            borderRadius: "10px",
            fontSize: "inherit",
            fontWeight: "inherit",
            lineHeight: "inherit",
            letterSpacing: "inherit",
            textAlign: "left",
            "&.Mui-focusVisible": { outline: `2px solid ${night.accent}` },
          }}
        >
          {plan.name}
          <ExpandMoreRounded sx={{ color: night.accent }} />
        </ButtonBase>
      }
      subtitle={
        plan.status === "active"
          ? plan.goal
          : `${plan.statusLabel} · ${plan.goal}`
      }
      actions={
        <IconButton aria-label="Plan options" onClick={() => setSheet("menu")}>
          <MoreHorizRounded />
        </IconButton>
      }
    >
      <WeekStrip
        weeks={plan.weeks}
        selectedNumber={week.number}
        onSelect={setWeekNumber}
      />

      <Box
        component="ol"
        aria-label={`Week ${week.number}`}
        sx={{ ...cardSx, m: 0, px: 4, py: 1, listStyle: "none" }}
      >
        {week.days.map((day) => (
          <DayRow
            key={day.weekday}
            day={day}
            isPending={isPending}
            openWorkoutHref={openWorkoutHref}
            onAdd={() => openDay(day, "add")}
            onEdit={() => openDay(day, "edit")}
            onStart={(planWorkoutId) =>
              runForPlan(startPlannedWorkoutAction, { planWorkoutId })
            }
          />
        ))}
      </Box>

      {plan.status === "draft" ? (
        <Button
          variant="contained"
          disabled={plan.totalCount === 0}
          onClick={() => setSheet("start")}
        >
          Start plan
        </Button>
      ) : (
        <Typography
          color="text.secondary"
          sx={{ textAlign: "center", fontSize: 14 }}
        >
          {plan.completedCount} of {plan.totalCount} workouts done
        </Typography>
      )}

      <Sheet open={sheet === "plans"} title="Plans" onClose={closeSheet}>
        <PlanLinks plans={plans} currentId={plan.id} onSelect={closeSheet} />
        <Button
          variant="outlined"
          startIcon={<AddRounded />}
          onClick={() => setSheet("new")}
          sx={{ mt: 4, flexShrink: 0 }}
        >
          New plan
        </Button>
      </Sheet>

      <Sheet open={sheet === "new"} title="New plan" onClose={closeSheet}>
        <PlanDetailsForm
          submitLabel="Create plan"
          isPending={isPending}
          onSubmit={(fields) => run(createPlanAction, fields)}
        />
      </Sheet>

      <Sheet open={sheet === "menu"} title={plan.name} onClose={closeSheet}>
        {isEditable ? (
          <>
            <MenuRow
              icon={<EditOutlined />}
              label="Edit plan"
              detail="Name, goal, weeks"
              onClick={() => setSheet("details")}
            />
            {previousWeek ? (
              <MenuRow
                icon={<RepeatRounded />}
                label={`Copy week ${previousWeek.number} to week ${week.number}`}
                detail={copyProblem ?? undefined}
                disabled={isPending || copyProblem !== null}
                onClick={() =>
                  runForPlan(copyPreviousPlanWeekAction, {
                    targetWeekNumber: String(week.number),
                  })
                }
              />
            ) : null}
          </>
        ) : null}
        <MenuRow
          icon={<ContentCopyRounded />}
          label="Duplicate as a new draft"
          disabled={isPending}
          onClick={() => runForPlan(duplicatePlanAction)}
        />
        {plan.status === "active" || plan.status === "completed" ? (
          <MenuRow
            icon={<ArchiveOutlined />}
            label="Archive plan"
            onClick={() => setSheet("archive")}
          />
        ) : null}
        {plan.status === "draft" ? (
          <MenuRow
            icon={<DeleteOutlineRounded />}
            label="Delete draft"
            onClick={() => setSheet("delete")}
          />
        ) : null}
      </Sheet>

      <Sheet open={sheet === "details"} title="Edit plan" onClose={closeSheet}>
        <PlanDetailsForm
          initialValues={plan}
          submitLabel="Save"
          isPending={isPending}
          onSubmit={(fields) => runForPlan(updatePlanDetailsAction, fields)}
        />
      </Sheet>

      <Sheet open={sheet === "start"} title="Start plan" onClose={closeSheet}>
        <Box
          component="form"
          onSubmit={(event) => {
            event.preventDefault();
            runForPlan(startPlanAction, { startDate });
          }}
          sx={formSx}
        >
          <TextField
            label="First day"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            helperText="Workouts before this day in week 1 are removed."
            slotProps={{ inputLabel: { shrink: true } }}
            required
            fullWidth
          />
          <Button type="submit" variant="contained" loading={isPending}>
            Start plan
          </Button>
        </Box>
      </Sheet>

      <ConfirmSheet
        open={sheet === "archive"}
        title={`Archive ${plan.name}?`}
        text="It stops, and stays in your list of plans to look back at."
        confirmLabel="Archive"
        isPending={isPending}
        onClose={closeSheet}
        onConfirm={() => runForPlan(archivePlanAction)}
      />
      <ConfirmSheet
        open={sheet === "delete"}
        title={`Delete ${plan.name}?`}
        text="This cannot be undone. Your workouts stay in the library."
        confirmLabel="Delete"
        isPending={isPending}
        onClose={closeSheet}
        onConfirm={() => runForPlan(deletePlanAction)}
      />

      <Sheet
        open={sheet === "add"}
        title={selectedDay?.longLabel ?? ""}
        onClose={closeSheet}
      >
        {workouts.length === 0 ? (
          <Box sx={formSx}>
            <Typography>Build a workout first, then plan it here.</Typography>
            <Button component={NextLink} href="/workouts" variant="contained">
              Go to your workouts
            </Button>
          </Box>
        ) : (
          workouts.map((workout) => (
            <MenuRow
              key={workout.id}
              label={workout.name}
              detail={workout.isReady ? undefined : "Not finished yet"}
              disabled={isPending}
              onClick={() =>
                runForPlan(upsertPlanWorkoutAction, {
                  weekNumber: String(week.number),
                  weekday: String(selectedDay?.weekday),
                  workoutTemplateId: workout.id,
                })
              }
            />
          ))
        )}
      </Sheet>

      <Sheet
        open={sheet === "edit"}
        title={selectedDay?.workout?.name ?? ""}
        onClose={closeSheet}
      >
        {selectedDay?.workout ? (
          <DayEditor
            key={selectedDay.workout.id}
            day={selectedDay}
            workout={selectedDay.workout}
            weekNumber={week.number}
            weeks={plan.weeks}
            workouts={workouts}
            canSkip={plan.status === "active"}
            isPending={isPending}
            onRun={runForPlan}
          />
        ) : null}
      </Sheet>
    </NightPage>
  );
}

/** The plan tab before there is an active plan or a draft. */
export function NoPlanScreen({ plans }: { plans: PlanListItem[] }) {
  const { notify, bar } = useNotices();
  const { isPending, run } = useServerAction(notify);

  return (
    <NightPage title="New plan" notices={bar}>
      <Box sx={{ ...cardSx, p: 4 }}>
        <PlanDetailsForm
          submitLabel="Create plan"
          isPending={isPending}
          onSubmit={(fields) => run(createPlanAction, fields)}
        />
      </Box>
      {plans.length > 0 ? (
        <Box sx={{ ...cardSx, px: 3, "& > :last-child": { border: 0 } }}>
          <PlanLinks plans={plans} />
        </Box>
      ) : null}
    </NightPage>
  );
}

const formSx = {
  display: "flex",
  flexDirection: "column",
  gap: 4,
  pt: 2,
} as const;

function getCopyProblem(week: PlanWeek, previousWeek: PlanWeek | undefined) {
  const plannedDays = previousWeek?.days.filter((day) => day.workout) ?? [];

  if (plannedDays.length === 0) {
    return "Nothing to copy";
  }

  if (week.days.some((day) => day.workout)) {
    return "Only into an empty week";
  }

  return plannedDays.every((day) => week.days[day.weekday - 1].isOpen)
    ? null
    : "Has past days";
}

function PlanLinks({
  plans,
  currentId,
  onSelect,
}: {
  plans: PlanListItem[];
  currentId?: string;
  onSelect?: () => void;
}) {
  return plans.map((plan) => (
    <MenuRow
      key={plan.id}
      href={`/plans/${plan.id}`}
      isCurrent={plan.id === currentId}
      label={plan.name}
      detail={plan.statusLabel}
      onClick={onSelect}
    />
  ));
}

function WeekStrip({
  weeks,
  selectedNumber,
  onSelect,
}: {
  weeks: PlanWeek[];
  selectedNumber: number;
  onSelect: (weekNumber: number) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const selected = list?.querySelector<HTMLElement>("[aria-pressed=true]");

    // Scrolls only this strip, never the page.
    if (list && selected) {
      list.scrollLeft =
        selected.offsetLeft - (list.clientWidth - selected.clientWidth) / 2;
    }
  }, [selectedNumber]);

  return (
    <Box
      ref={listRef}
      role="group"
      aria-label="Weeks"
      sx={{
        ...cardSx,
        position: "relative",
        display: "flex",
        gap: 0.5,
        p: 2,
        overflowX: "auto",
        scrollbarWidth: "none",
      }}
    >
      {weeks.map((week) => {
        const isSelected = week.number === selectedNumber;

        return (
          <ButtonBase
            key={week.number}
            type="button"
            aria-label={`Week ${week.number}`}
            aria-pressed={isSelected}
            onClick={() => onSelect(week.number)}
            sx={{
              flex: "1 0 40px",
              flexDirection: "column",
              justifyContent: "flex-start",
              gap: 1.25,
              minHeight: 72,
              py: 2,
              border: "1px solid",
              borderColor: isSelected ? night.accent : "transparent",
              borderRadius: "12px",
              bgcolor: isSelected ? night.accentSoft : "transparent",
              color: isSelected ? night.text : night.muted,
              fontSize: 16,
              fontWeight: 600,
              "&.Mui-focusVisible": { outline: `2px solid ${night.accent}` },
            }}
          >
            {week.number}
            <Box
              component="span"
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 0.75,
              }}
            >
              {week.days.map((day) =>
                day.workout ? (
                  <Box
                    component="span"
                    key={day.weekday}
                    sx={{
                      width: 7,
                      height: 7,
                      borderRadius: "50%",
                      bgcolor:
                        day.workout.state === "completed" ||
                        day.workout.state === "partial"
                          ? night.text
                          : "#3d5482",
                    }}
                  />
                ) : null,
              )}
            </Box>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

function DayRow({
  day,
  isPending,
  openWorkoutHref,
  onAdd,
  onEdit,
  onStart,
}: {
  day: PlanDay;
  isPending: boolean;
  openWorkoutHref: string | null;
  onAdd: () => void;
  onEdit: () => void;
  onStart: (planWorkoutId: string) => void;
}) {
  const { workout } = day;
  const stateLabel = workout ? STATE_LABELS[workout.state] : undefined;
  const canOpen = workout ? workout.canEdit || workout.canRestore : day.isOpen;
  const content = (
    <>
      <Box
        component="span"
        sx={{
          width: 74,
          flexShrink: 0,
          color: day.isToday ? night.accent : night.muted,
          fontSize: 15,
        }}
      >
        {day.shortLabel}
      </Box>
      <Box
        component="span"
        sx={{
          flex: 1,
          minWidth: 0,
          overflowWrap: "anywhere",
          color: workout && !stateLabel ? night.text : night.muted,
          fontSize: workout ? 17 : 15,
          fontWeight: workout ? 650 : 400,
        }}
      >
        {workout?.name ?? "Rest"}
      </Box>
      {stateLabel ? (
        <Box component="span" sx={{ color: night.muted, fontSize: 14 }}>
          {stateLabel}
        </Box>
      ) : null}
      {workout?.state === "completed" ? (
        <CheckRounded sx={{ fontSize: 20, color: night.muted }} />
      ) : null}
      {canOpen && !workout?.canStart ? (
        workout ? (
          <ChevronRightRounded sx={{ color: night.muted }} />
        ) : (
          <AddRounded sx={{ color: night.muted }} />
        )
      ) : null}
    </>
  );
  const contentSx = {
    flex: 1,
    minWidth: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 2,
    minHeight: 54,
    textAlign: "left",
    "&.Mui-focusVisible": { outline: `2px solid ${night.accent}` },
  } as const;

  return (
    <Box
      component="li"
      aria-current={day.isToday ? "date" : undefined}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 2,
        "& + &": { borderTop: `1px solid ${night.line}` },
      }}
    >
      {canOpen ? (
        <ButtonBase
          type="button"
          aria-label={
            workout
              ? `Change ${workout.name}, ${day.longLabel}`
              : `Add a workout, ${day.longLabel}`
          }
          onClick={workout ? onEdit : onAdd}
          sx={contentSx}
        >
          {content}
        </ButtonBase>
      ) : (
        <Box sx={contentSx}>{content}</Box>
      )}
      {workout?.canStart ? (
        openWorkoutHref ? (
          <Button
            component={NextLink}
            href={openWorkoutHref}
            variant="contained"
            sx={startButtonSx}
          >
            Continue
          </Button>
        ) : (
          <Button
            variant="contained"
            disabled={isPending}
            onClick={() => onStart(workout.id)}
            sx={startButtonSx}
          >
            Start
          </Button>
        )
      ) : null}
    </Box>
  );
}

const startButtonSx = {
  minHeight: 44,
  my: 2,
  px: 4.5,
  borderRadius: "14px",
} as const;

function DayEditor({
  day,
  workout,
  weekNumber: currentWeekNumber,
  weeks,
  workouts,
  canSkip,
  isPending,
  onRun,
}: {
  day: PlanDay;
  workout: PlanDayWorkout;
  weekNumber: number;
  weeks: PlanWeek[];
  workouts: PlanWorkoutOption[];
  canSkip: boolean;
  isPending: boolean;
  onRun: (action: ServerAction, fields: Record<string, string>) => void;
}) {
  const [weekNumber, setWeekNumber] = useState(currentWeekNumber);
  const [weekday, setWeekday] = useState<number | null>(day.weekday);
  const [templateId, setTemplateId] = useState(workout.templateId);
  const days = weeks[weekNumber - 1].days;
  const isFree = (item: PlanDay) =>
    item.isOpen && (item.workout === null || item.workout.id === workout.id);

  if (workout.canRestore) {
    return (
      <Box sx={formSx}>
        <Typography color="text.secondary" sx={{ px: 1 }}>
          Skipped on {day.longLabel}.
        </Typography>
        <Button
          variant="contained"
          startIcon={<ReplayRounded />}
          loading={isPending}
          onClick={() =>
            onRun(unskipPlanWorkoutAction, { planWorkoutId: workout.id })
          }
        >
          Put it back
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ ...formSx, pt: 0 }}>
      <Typography color="text.secondary" sx={{ px: 1, fontSize: 15 }}>
        {day.longLabel}
      </Typography>
      <Box
        role="group"
        aria-label="Day"
        sx={{ display: "flex", gap: 1, justifyContent: "space-between" }}
      >
        {days.map((item) => {
          const isSelected = item.weekday === weekday;

          return (
            <ButtonBase
              key={item.weekday}
              type="button"
              aria-label={item.longLabel}
              aria-pressed={isSelected}
              disabled={!isFree(item)}
              onClick={() => setWeekday(item.weekday)}
              sx={{
                flex: 1,
                height: 48,
                border: "1px solid",
                borderColor: isSelected ? night.accent : "transparent",
                borderRadius: "14px",
                bgcolor: isSelected ? night.accentSoft : night.control,
                fontSize: 15,
                fontWeight: 600,
                "&.Mui-disabled": {
                  bgcolor: "transparent",
                  color: night.muted,
                  opacity: 0.6,
                },
                "&.Mui-focusVisible": { outline: `2px solid ${night.accent}` },
              }}
            >
              {item.shortLabel.slice(0, 3)}
            </ButtonBase>
          );
        })}
      </Box>
      <Box sx={{ display: "flex", gap: 2.5 }}>
        <TextField
          select
          label="Week"
          value={weekNumber}
          onChange={(event) => {
            const nextWeekNumber = Number(event.target.value);
            const sameDay = weeks[nextWeekNumber - 1].days.find(
              (item) => item.weekday === weekday && isFree(item),
            );

            setWeekNumber(nextWeekNumber);
            setWeekday(sameDay?.weekday ?? null);
          }}
          fullWidth
        >
          {weeks
            .filter((week) => week.days.some((item) => item.isOpen))
            .map((week) => (
              <MenuItem key={week.number} value={week.number}>
                Week {week.number}
              </MenuItem>
            ))}
        </TextField>
        <TextField
          select
          label="Workout"
          value={templateId}
          onChange={(event) => setTemplateId(event.target.value)}
          fullWidth
        >
          {workouts.map((option) => (
            <MenuItem key={option.id} value={option.id}>
              {option.name}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      <Box sx={{ display: "flex", gap: 2.5 }}>
        {canSkip ? (
          <Button
            variant="outlined"
            startIcon={<SkipNextRounded />}
            disabled={isPending}
            onClick={() =>
              onRun(skipPlanWorkoutAction, { planWorkoutId: workout.id })
            }
            sx={{ flex: 1 }}
          >
            Skip
          </Button>
        ) : null}
        <Button
          variant="outlined"
          startIcon={<DeleteOutlineRounded />}
          disabled={isPending}
          onClick={() =>
            onRun(removePlanWorkoutAction, { planWorkoutId: workout.id })
          }
          sx={{ flex: 1 }}
        >
          Remove
        </Button>
      </Box>
      <Button
        variant="contained"
        loading={isPending}
        disabled={weekday === null}
        onClick={() =>
          onRun(upsertPlanWorkoutAction, {
            existingPlanWorkoutId: workout.id,
            weekNumber: String(weekNumber),
            weekday: String(weekday),
            workoutTemplateId: templateId,
          })
        }
      >
        {weekday === null ? "Choose a free day" : "Save"}
      </Button>
    </Box>
  );
}

function PlanDetailsForm({
  initialValues,
  submitLabel,
  isPending,
  onSubmit,
}: {
  initialValues?: { name: string; goal: string; durationWeeks: number };
  submitLabel: string;
  isPending: boolean;
  onSubmit: (fields: Record<string, string>) => void;
}) {
  const [name, setName] = useState(initialValues?.name ?? "");
  const [goal, setGoal] = useState(initialValues?.goal ?? "");
  const [weeks, setWeeks] = useState(
    String(initialValues?.durationWeeks ?? 12),
  );

  return (
    <Box
      component="form"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ name, goal, durationWeeks: weeks });
      }}
      sx={formSx}
    >
      <TextField
        label="Name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        slotProps={{ htmlInput: { maxLength: 80, autoComplete: "off" } }}
        required
        fullWidth
      />
      <TextField
        label="Goal"
        value={goal}
        onChange={(event) => setGoal(event.target.value)}
        slotProps={{ htmlInput: { maxLength: 160, autoComplete: "off" } }}
        required
        fullWidth
      />
      <TextField
        label="Weeks"
        value={weeks}
        onChange={(event) => setWeeks(event.target.value)}
        slotProps={{ htmlInput: { inputMode: "numeric", autoComplete: "off" } }}
        required
        fullWidth
      />
      <Button type="submit" variant="contained" loading={isPending}>
        {submitLabel}
      </Button>
    </Box>
  );
}
