"use client";

import { useEffect, useOptimistic, useRef, useState } from "react";

import CheckRounded from "@mui/icons-material/CheckRounded";
import TuneRounded from "@mui/icons-material/TuneRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { Sheet } from "@/components/app/Sheet";
import type { LoadRecommendation } from "@/features/workouts/load-recommendations";
import {
  formatSet,
  formatSetList,
  getPlannedSetCount,
  normalizeDecimal,
} from "@/features/workouts/set-format";
import type { ExerciseUnit } from "@/lib/exercise-units";
import type { RepsBasis, SetType } from "@/lib/training-metadata";
import { night } from "@/nightTheme";

import { ChoiceButton, RepsLeft, SetSteppers } from "./controls";
import { SetDetailFields, SetEditor, type SetDetails } from "./set-sheet";
import type { Notice } from "@/components/app/notices";
import {
  useServerAction,
  type ServerAction,
} from "@/components/app/use-server-action";

export type WorkoutScreenSet = {
  id: string;
  reps: number | null;
  weight: number | null;
  rir: number | null;
  setType: SetType | null;
  repsBasis: RepsBasis | null;
};

export type WorkoutScreenEntry = {
  id: string;
  name: string;
  category: string;
  unit: ExerciseUnit;
  setsReps: string | null;
  restTime: string | null;
  notes: string | null;
  nextLoadRecommendation: LoadRecommendation | null;
  previousSets: { reps: number; weight: number }[];
  previousRecommendation: LoadRecommendation | null;
  sets: WorkoutScreenSet[];
};

export type ExerciseActions = {
  createSet: ServerAction;
  updateSet: ServerAction;
  removeSet: ServerAction;
  advance: ServerAction;
  complete: ServerAction;
};

type ExerciseViewProps = {
  sessionId: string;
  entry: WorkoutScreenEntry;
  /** The exercise the workout is at; false while looking at another one. */
  isActive: boolean;
  activeName: string;
  nextName: string | null;
  needsBodyweight: boolean;
  /** Set when "Finish workout" was chosen from the menu. */
  isFinishing: boolean;
  onCancelFinish: () => void;
  onBackToActive: () => void;
  onLogged: () => void;
  onAddBodyweight: () => void;
  notify: (notice: Notice) => void;
  actions: ExerciseActions;
};

const RECOMMENDATIONS = [
  ["decrease", "Lighter"],
  ["keep", "Same"],
  ["increase", "Heavier"],
] as const;

const PREVIOUS_ADVICE = {
  decrease: "go lighter",
  keep: "same again",
  increase: "go heavier",
} as const;

function isWorkingSet(set: WorkoutScreenSet) {
  return set.setType !== "warmup" && set.reps !== null && set.weight !== null;
}

function describeSet(set: Pick<WorkoutScreenSet, "rir" | keyof SetDetails>) {
  return [
    set.setType === "warmup" ? "warm-up" : null,
    set.repsBasis === "per_side" ? "per side" : null,
    set.rir === null ? null : `${set.rir} left`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function ExerciseView({
  sessionId,
  entry,
  isActive,
  activeName,
  nextName,
  needsBodyweight,
  isFinishing,
  onCancelFinish,
  onBackToActive,
  onLogged,
  onAddBodyweight,
  notify,
  actions,
}: ExerciseViewProps) {
  const [sets, addOptimisticSet] = useOptimistic(
    entry.sets,
    (current, set: WorkoutScreenSet) => [...current, set],
  );
  const { isPending, run } = useServerAction(notify);
  const lastSet = entry.sets.findLast(isWorkingSet) ?? entry.previousSets[0];
  const [weight, setWeight] = useState(
    String(lastSet?.weight ?? (entry.unit === "time" ? 30 : 0)),
  );
  const [reps, setReps] = useState(
    String(lastSet?.reps ?? (entry.unit === "time" ? 1 : 8)),
  );
  const [rir, setRir] = useState<number | null>(null);
  const [details, setDetails] = useState<SetDetails>({
    setType: "working",
    repsBasis: entry.sets.at(-1)?.repsBasis ?? null,
  });
  const [isAsking, setIsAsking] = useState(false);
  const [wantsAnotherSet, setWantsAnotherSet] = useState(false);
  const [recommendation, setRecommendation] = useState(
    entry.nextLoadRecommendation,
  );
  const [openSet, setOpenSet] = useState<WorkoutScreenSet | "next" | null>(
    null,
  );
  const currentRowRef = useRef<HTMLLIElement>(null);

  const plannedSets = getPlannedSetCount(entry.setsReps);
  const workingSets = sets.filter(isWorkingSet).length;
  const isPlanDone =
    plannedSets !== null && workingSets >= plannedSets && !wantsAnotherSet;
  const mode =
    isActive && (isFinishing || isAsking || isPlanDone) ? "ask" : "log";
  const remainingSets = Math.max(
    mode === "log" ? 1 : 0,
    (plannedSets ?? 0) - workingSets,
  );
  const endsWorkout = isFinishing || nextName === null;

  useEffect(() => {
    // Only the list inside this screen scrolls; the page itself never moves.
    currentRowRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [sets.length]);

  function logSet() {
    const values = {
      weight: normalizeDecimal(weight),
      reps: reps.trim(),
      setType: details.setType ?? "working",
      repsBasis: details.repsBasis ?? "",
      rir: details.setType === "warmup" || rir === null ? "" : String(rir),
    };
    const optimisticReps = Number(values.reps);
    const optimisticWeight = Number(values.weight);

    run(
      actions.createSet,
      { sessionId, entryId: entry.id, ...values },
      {
        optimistic: () => {
          if (
            values.reps &&
            values.weight &&
            optimisticReps > 0 &&
            Number.isFinite(optimisticWeight)
          ) {
            addOptimisticSet({
              id: "saving",
              reps: optimisticReps,
              weight: optimisticWeight,
              rir: values.rir === "" ? null : Number(values.rir),
              setType: values.setType,
              repsBasis: details.repsBasis,
            });
          }
        },
        onSuccess: () => {
          setRir(null);
          setDetails({ ...details, setType: "working" });
          setWantsAnotherSet(false);
          setIsAsking(false);
          onLogged();
        },
      },
    );
  }

  function advance(nextLoadRecommendation: LoadRecommendation | null) {
    setRecommendation(nextLoadRecommendation);
    run(actions.advance, {
      sessionId,
      nextLoadRecommendation: nextLoadRecommendation ?? "",
    });
  }

  function finishWorkout() {
    run(actions.complete, {
      sessionId,
      outcome: "completed",
      nextLoadRecommendation: recommendation ?? "",
    });
  }

  function returnToLogging() {
    setIsAsking(false);
    setWantsAnotherSet(true);
    onCancelFinish();
  }

  const leaveButton = (
    <Button
      type="button"
      variant="outlined"
      disabled={isPending}
      onClick={() => {
        if (!isActive) {
          onBackToActive();
        } else if (workingSets === 0 && nextName !== null) {
          advance(null);
        } else {
          setIsAsking(true);
        }
      }}
      sx={{ px: 5, maxWidth: "45%" }}
    >
      <Box
        component="span"
        sx={{
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {isActive
          ? nextName === null
            ? "Finish"
            : "Next"
          : `Back to ${activeName}`}
      </Box>
    </Button>
  );

  const target = [entry.setsReps, entry.restTime && `rest ${entry.restTime}`]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overscrollBehavior: "contain",
          px: 4,
          pt: 5,
          pb: 4,
        }}
      >
        <Box sx={{ px: 0.5, mb: 4 }}>
          <Typography
            component="h1"
            sx={{
              fontSize: 30,
              lineHeight: 1.15,
              fontWeight: 650,
              letterSpacing: "-0.035em",
            }}
          >
            {entry.name}
          </Typography>
          {target ? (
            <Typography sx={{ mt: 1.5, fontSize: 16, lineHeight: 1.4 }}>
              {target}
            </Typography>
          ) : null}
          <Typography
            color="text.secondary"
            sx={{ mt: 0.5, fontSize: 15, lineHeight: 1.4 }}
          >
            {entry.previousSets.length > 0
              ? `Last time ${formatSetList(entry.unit, entry.previousSets)}`
              : "First time"}
            {entry.previousRecommendation ? (
              <Box component="span" sx={{ color: night.text, fontWeight: 600 }}>
                {` · ${PREVIOUS_ADVICE[entry.previousRecommendation]}`}
              </Box>
            ) : null}
          </Typography>
          {entry.notes ? (
            <Typography
              color="text.secondary"
              sx={{
                mt: 0.5,
                fontSize: 15,
                lineHeight: 1.4,
                whiteSpace: "pre-wrap",
              }}
            >
              {entry.notes}
            </Typography>
          ) : null}
        </Box>

        <Box
          component="ol"
          aria-label="Sets"
          sx={{
            m: 0,
            p: 0,
            listStyle: "none",
            display: "flex",
            flexDirection: "column",
            gap: 1.5,
          }}
        >
          {sets.map((set, index) => (
            <li key={set.id}>
              <ButtonBase
                type="button"
                aria-label={`Edit set ${index + 1}: ${formatSet(entry.unit, set)}`}
                disabled={isPending}
                onClick={() => setOpenSet(set)}
                sx={{ ...rowSx, bgcolor: night.panel }}
              >
                <Box component="span" sx={rowNumberSx}>
                  {index + 1}
                </Box>
                <Box component="span" sx={{ flex: 1, fontWeight: 650 }}>
                  {formatSet(entry.unit, set)}
                </Box>
                <Box component="span" sx={rowDetailSx}>
                  {describeSet(set)}
                </Box>
                <CheckRounded sx={{ ml: 2.5, fontSize: 21 }} />
              </ButtonBase>
            </li>
          ))}
          {Array.from({ length: remainingSets }, (_, index) =>
            index === 0 && mode === "log" ? (
              <li key="current" ref={currentRowRef} aria-current="step">
                <ButtonBase
                  type="button"
                  aria-label={`Options for set ${sets.length + 1}`}
                  onClick={() => setOpenSet("next")}
                  sx={{
                    ...rowSx,
                    borderColor: night.accent,
                    bgcolor: night.accentSoft,
                  }}
                >
                  <Box component="span" sx={rowNumberSx}>
                    {sets.length + 1}
                  </Box>
                  <Box component="span" sx={{ flex: 1, fontWeight: 650 }}>
                    {formatSet(entry.unit, {
                      reps: Number(reps) || 0,
                      weight: Number(normalizeDecimal(weight)) || 0,
                    })}
                  </Box>
                  <Box component="span" sx={rowDetailSx}>
                    {describeSet({ ...details, rir: null })}
                  </Box>
                  <TuneRounded
                    sx={{ ml: 2.5, fontSize: 20, color: night.muted }}
                  />
                </ButtonBase>
              </li>
            ) : (
              <Box
                component="li"
                key={`planned-${index}`}
                sx={{ ...rowSx, bgcolor: night.panel, color: night.muted }}
              >
                <Box component="span" sx={rowNumberSx}>
                  {sets.length + index + 1}
                </Box>
                –
              </Box>
            ),
          )}
        </Box>
      </Box>

      <Box
        component="section"
        aria-label={mode === "ask" ? "Exercise finished" : "Log a set"}
        sx={{
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          gap: 4,
          px: 4,
          pt: 4,
          pb: "max(20px, env(safe-area-inset-bottom))",
          borderTop: `1px solid ${night.line}`,
          borderRadius: "24px 24px 0 0",
          bgcolor: night.panel,
        }}
      >
        {mode === "ask" ? (
          <>
            {workingSets > 0 ? (
              <>
                <div>
                  <Typography
                    component="h2"
                    sx={{
                      fontSize: 20,
                      fontWeight: 650,
                      letterSpacing: "-0.02em",
                    }}
                  >
                    What about next time?
                  </Typography>
                  {endsWorkout ? null : (
                    <Typography color="text.secondary" sx={{ fontSize: 15 }}>
                      Then on to {nextName}.
                    </Typography>
                  )}
                </div>
                <Box
                  role="group"
                  aria-label="Next time"
                  sx={{ display: "flex", gap: 2 }}
                >
                  {RECOMMENDATIONS.map(([value, label]) => (
                    <ChoiceButton
                      key={value}
                      height={64}
                      disabled={isPending}
                      selected={recommendation === value}
                      onClick={() =>
                        endsWorkout ? setRecommendation(value) : advance(value)
                      }
                    >
                      {label}
                    </ChoiceButton>
                  ))}
                </Box>
              </>
            ) : null}
            <Box sx={{ display: "flex", gap: 2.5 }}>
              <Button
                type="button"
                variant="outlined"
                disabled={isPending}
                onClick={returnToLogging}
                sx={{ flex: 1 }}
              >
                {workingSets > 0 ? "Log another set" : "Back"}
              </Button>
              {endsWorkout ? (
                <Button
                  type="button"
                  variant="contained"
                  loading={isPending}
                  disabled={workingSets > 0 && recommendation === null}
                  onClick={finishWorkout}
                  sx={{ flex: 1 }}
                >
                  Finish workout
                </Button>
              ) : null}
            </Box>
          </>
        ) : needsBodyweight ? (
          <>
            <Typography sx={{ fontSize: 16, lineHeight: 1.45 }}>
              Add your bodyweight to log this exercise.
            </Typography>
            <Box sx={{ display: "flex", gap: 2.5 }}>
              {leaveButton}
              <Button
                type="button"
                variant="contained"
                onClick={onAddBodyweight}
                sx={{ flex: 1 }}
              >
                Add bodyweight
              </Button>
            </Box>
          </>
        ) : (
          <Box
            component="form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!isPending) {
                logSet();
              }
            }}
            sx={{ display: "flex", flexDirection: "column", gap: 4 }}
          >
            <SetSteppers
              unit={entry.unit}
              weight={weight}
              reps={reps}
              onWeightChange={setWeight}
              onRepsChange={setReps}
            />
            {details.setType === "warmup" ? null : (
              <RepsLeft value={rir} onChange={setRir} />
            )}
            <Box sx={{ display: "flex", gap: 2.5 }}>
              {leaveButton}
              <Button
                type="submit"
                variant="contained"
                disabled={isPending}
                sx={{
                  flex: 1,
                  // Stay orange while saving, so the button does not flicker.
                  "&.Mui-disabled": {
                    bgcolor: night.accent,
                    color: night.onAccent,
                    opacity: 0.8,
                  },
                }}
              >
                {details.setType === "warmup"
                  ? "Log warm-up"
                  : `Log set ${sets.length + 1}`}
              </Button>
            </Box>
          </Box>
        )}
      </Box>

      <Sheet
        open={openSet !== null}
        title={
          openSet === null || openSet === "next"
            ? "Next set"
            : `Set ${entry.sets.findIndex((set) => set.id === openSet.id) + 1}`
        }
        onClose={() => setOpenSet(null)}
      >
        {openSet === "next" ? (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 4.5 }}>
            <SetDetailFields value={details} onChange={setDetails} />
            <Button
              type="button"
              variant="contained"
              onClick={() => setOpenSet(null)}
            >
              Done
            </Button>
          </Box>
        ) : openSet ? (
          <SetEditor
            key={openSet.id}
            unit={entry.unit}
            initialValues={{
              weight: openSet.weight === null ? "" : String(openSet.weight),
              reps: openSet.reps === null ? "" : String(openSet.reps),
              rir: openSet.rir,
              setType: openSet.setType,
              repsBasis: openSet.repsBasis,
            }}
            canDelete={entry.sets.length > 1}
            isPending={isPending}
            onSave={(values) =>
              run(
                actions.updateSet,
                {
                  sessionId,
                  setId: openSet.id,
                  weight: normalizeDecimal(values.weight),
                  reps: values.reps.trim(),
                  setType: values.setType ?? "",
                  repsBasis: values.repsBasis ?? "",
                  rir: values.rir === null ? "" : String(values.rir),
                },
                { onSuccess: () => setOpenSet(null) },
              )
            }
            onDelete={() =>
              run(
                actions.removeSet,
                { sessionId, setId: openSet.id },
                { onSuccess: () => setOpenSet(null) },
              )
            }
          />
        ) : null}
      </Sheet>
    </>
  );
}

const rowSx = {
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-start",
  width: "100%",
  minHeight: 50,
  px: 3.5,
  border: "1px solid transparent",
  borderRadius: "14px",
  color: night.text,
  fontSize: 17,
  textAlign: "left",
  "&.Mui-focusVisible": { outline: `2px solid ${night.accent}` },
} as const;

const rowNumberSx = {
  width: 34,
  flexShrink: 0,
  color: night.muted,
  fontSize: 15,
} as const;

const rowDetailSx = { color: night.muted, fontSize: 14 } as const;
