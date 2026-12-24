"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";

import AddRounded from "@mui/icons-material/AddRounded";
import ArrowBackIosNewRounded from "@mui/icons-material/ArrowBackIosNewRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import FormatListNumberedRounded from "@mui/icons-material/FormatListNumberedRounded";
import MonitorWeightOutlined from "@mui/icons-material/MonitorWeightOutlined";
import MoreHorizRounded from "@mui/icons-material/MoreHorizRounded";
import PlaylistAddRounded from "@mui/icons-material/PlaylistAddRounded";
import StopCircleOutlined from "@mui/icons-material/StopCircleOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import GlobalStyles from "@mui/material/GlobalStyles";
import IconButton from "@mui/material/IconButton";
import Snackbar from "@mui/material/Snackbar";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { ThemeProvider } from "@mui/material/styles";

import NextLink from "@/components/app/NextLink";
import { normalizeDecimal } from "@/features/workouts/set-format";
import nightTheme, { night } from "@/nightTheme";

import { Sheet } from "./controls";
import {
  ExercisePickerForm,
  type ExerciseOption,
} from "./exercise-picker-form";
import {
  ExerciseView,
  type ExerciseActions,
  type WorkoutScreenEntry,
} from "./exercise-view";
import { selectWorkoutInputValueOnFocus } from "./numeric-input-behavior";
import { PlannedExerciseOrderList } from "./planned-exercise-order-list";
import {
  useWorkoutAction,
  type Notice,
  type WorkoutAction,
} from "./use-workout-action";

type SheetName =
  "menu" | "bodyweight" | "exercises" | "add" | "remove" | "save" | "end";

type WorkoutScreenProps = {
  sessionId: string;
  title: string;
  workoutNotes: string | null;
  suggestedWorkoutName: string;
  bodyweightKg: number | null;
  currentBodyweightKg: number | null;
  entries: WorkoutScreenEntry[];
  activeEntryId: string | null;
  exerciseOptions: ExerciseOption[];
  initialNotice: Notice | null;
  actions: ExerciseActions & {
    addExercise: WorkoutAction;
    removeExercise: WorkoutAction;
    reorder: WorkoutAction;
    updateBodyweight: WorkoutAction;
    saveAsWorkout: WorkoutAction;
  };
};

/**
 * Matches the screen to the part of the page that the on-screen keyboard leaves
 * free, so the log button stays visible while typing.
 */
function useVisibleArea() {
  const [area, setArea] = useState<{ top: number; height: number } | null>(
    null,
  );

  useEffect(() => {
    const viewport = window.visualViewport;

    if (!viewport) {
      return;
    }

    const update = () => {
      // While pinch-zoomed the viewport also shrinks; leave the layout alone.
      if (viewport.scale > 1.01) {
        return;
      }

      const isKeyboardOpen = window.innerHeight - viewport.height > 120;
      setArea(
        isKeyboardOpen
          ? { top: viewport.offsetTop, height: viewport.height }
          : null,
      );
    };

    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);

    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, []);

  return area;
}

function MenuRow({
  icon,
  label,
  detail,
  onClick,
  disabled = false,
}: {
  icon?: ReactNode;
  label: string;
  detail?: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <ButtonBase
      type="button"
      disabled={disabled}
      onClick={onClick}
      sx={{
        display: "flex",
        justifyContent: "flex-start",
        gap: 3.5,
        width: "100%",
        minHeight: 56,
        px: 1,
        py: 2,
        borderBottom: `1px solid ${night.line}`,
        color: night.text,
        fontSize: 17,
        fontWeight: 550,
        textAlign: "left",
        "&.Mui-focusVisible": { outline: `2px solid ${night.accent}` },
        "&.Mui-disabled": { opacity: 0.5 },
      }}
    >
      {icon}
      <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
        {label}
      </Box>
      {detail ? (
        <Box
          component="span"
          sx={{ color: night.muted, fontSize: 15, fontWeight: 400 }}
        >
          {detail}
        </Box>
      ) : null}
    </ButtonBase>
  );
}

function BodyweightForm({
  initialValue,
  isPending,
  onSave,
}: {
  initialValue: string;
  isPending: boolean;
  onSave: (value: string) => void;
}) {
  const [value, setValue] = useState(initialValue);

  return (
    <Box
      component="form"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(normalizeDecimal(value));
      }}
      sx={{ display: "flex", flexDirection: "column", gap: 4, pt: 2 }}
    >
      <TextField
        autoFocus
        label="Bodyweight (kg)"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onFocus={selectWorkoutInputValueOnFocus}
        slotProps={{ htmlInput: { inputMode: "decimal", autoComplete: "off" } }}
        fullWidth
      />
      <Button type="submit" variant="contained" loading={isPending}>
        Save
      </Button>
    </Box>
  );
}

function SaveWorkoutForm({
  initialName,
  isPending,
  onSave,
}: {
  initialName: string;
  isPending: boolean;
  onSave: (name: string) => void;
}) {
  const [name, setName] = useState(initialName);

  return (
    <Box
      component="form"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(name);
      }}
      sx={{ display: "flex", flexDirection: "column", gap: 4, pt: 2 }}
    >
      <TextField
        label="Name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        slotProps={{ htmlInput: { maxLength: 80 } }}
        required
        fullWidth
      />
      <Button type="submit" variant="contained" loading={isPending}>
        Save
      </Button>
    </Box>
  );
}

export function WorkoutScreen({
  sessionId,
  title,
  workoutNotes,
  suggestedWorkoutName,
  bodyweightKg,
  currentBodyweightKg,
  entries,
  activeEntryId,
  exerciseOptions,
  initialNotice,
  actions,
}: WorkoutScreenProps) {
  const visibleArea = useVisibleArea();
  const [notice, setNotice] = useState<Notice | null>(initialNotice);
  const [isNoticeOpen, setIsNoticeOpen] = useState(initialNotice !== null);
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [viewedEntryId, setViewedEntryId] = useState<string | null>(null);
  const [isFinishing, setIsFinishing] = useState(false);

  const notify = useCallback((nextNotice: Notice) => {
    setNotice(nextNotice);
    setIsNoticeOpen(true);
  }, []);
  const { isPending, run } = useWorkoutAction(notify);

  const activeIndex = entries.findIndex((entry) => entry.id === activeEntryId);
  const activeEntry = entries[activeIndex] ?? null;
  const viewedEntry =
    entries.find((entry) => entry.id === viewedEntryId) ?? activeEntry;
  const viewedIndex = viewedEntry ? entries.indexOf(viewedEntry) : -1;
  const closeSheet = () => setSheet(null);

  function endWorkout(outcome: "partial" | "aborted" | "skipped") {
    run(actions.complete, { sessionId, outcome }, { onSuccess: closeSheet });
  }

  return (
    <ThemeProvider theme={nightTheme}>
      <GlobalStyles
        styles={{
          ".app-chrome": { display: "none !important" },
          body: {
            backgroundColor: `${night.background} !important`,
            backgroundImage: "none !important",
          },
        }}
      />
      <Box
        style={
          visibleArea
            ? { top: visibleArea.top, height: visibleArea.height }
            : undefined
        }
        sx={{
          position: "fixed",
          top: 0,
          insetInline: 0,
          height: "100dvh",
          bgcolor: "background.default",
          color: "text.primary",
          fontFamily: nightTheme.typography.fontFamily,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            height: "100%",
            maxWidth: 560,
            mx: "auto",
          }}
        >
          <Box
            component="header"
            sx={{
              flexShrink: 0,
              px: 2,
              pt: "max(8px, env(safe-area-inset-top))",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", height: 48 }}>
              <IconButton
                component={NextLink}
                href="/"
                aria-label="Back to Today"
              >
                <ArrowBackIosNewRounded sx={{ fontSize: 20 }} />
              </IconButton>
              <ButtonBase
                type="button"
                aria-label={`${title}, show all exercises`}
                onClick={() => setSheet("exercises")}
                sx={{
                  flex: 1,
                  minWidth: 0,
                  height: 44,
                  gap: 1,
                  borderRadius: "12px",
                  fontSize: 16,
                  "&.Mui-focusVisible": {
                    outline: `2px solid ${night.accent}`,
                  },
                }}
              >
                <Box
                  component="span"
                  sx={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    fontWeight: 650,
                  }}
                >
                  {title}
                </Box>
                {viewedIndex >= 0 ? (
                  <Box
                    component="span"
                    sx={{ flexShrink: 0, color: night.muted }}
                  >
                    · {viewedIndex + 1} of {entries.length}
                  </Box>
                ) : null}
                <ExpandMoreRounded
                  sx={{ fontSize: 20, color: night.accent, flexShrink: 0 }}
                />
              </ButtonBase>
              <IconButton
                aria-label="Workout options"
                onClick={() => setSheet("menu")}
              >
                <MoreHorizRounded />
              </IconButton>
            </Box>
            <Box aria-hidden sx={{ display: "flex", gap: 1.25, px: 2, pt: 1 }}>
              {entries.map((entry, index) => (
                <Box
                  key={entry.id}
                  sx={{
                    flex: 1,
                    height: 4,
                    borderRadius: "2px",
                    bgcolor:
                      index === viewedIndex
                        ? night.accent
                        : entry.sets.length > 0
                          ? night.text
                          : night.track,
                  }}
                />
              ))}
            </Box>
          </Box>

          {viewedEntry && activeEntry ? (
            <ExerciseView
              key={viewedEntry.id}
              sessionId={sessionId}
              entry={viewedEntry}
              isActive={viewedEntry.id === activeEntry.id}
              activeName={activeEntry.name}
              nextName={entries[activeIndex + 1]?.name ?? null}
              needsBodyweight={
                viewedEntry.unit === "bodyweight" && bodyweightKg === null
              }
              isFinishing={isFinishing}
              onCancelFinish={() => setIsFinishing(false)}
              onBackToActive={() => setViewedEntryId(null)}
              onLogged={() => {
                // Logging makes the viewed exercise the active one.
                setViewedEntryId(null);
                setIsFinishing(false);
              }}
              onAddBodyweight={() => setSheet("bodyweight")}
              notify={notify}
              actions={actions}
            />
          ) : (
            <Box
              sx={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: 4,
                px: 4,
              }}
            >
              <Typography
                component="h1"
                sx={{ fontSize: 24, fontWeight: 650, textAlign: "center" }}
              >
                No exercises yet
              </Typography>
              <Button variant="contained" onClick={() => setSheet("add")}>
                Add an exercise
              </Button>
              <Button variant="outlined" onClick={() => setSheet("end")}>
                End workout
              </Button>
            </Box>
          )}
        </Box>
      </Box>

      <Sheet open={sheet === "menu"} title={title} onClose={closeSheet}>
        {workoutNotes ? (
          <Typography
            color="text.secondary"
            sx={{ px: 1, pb: 2, fontSize: 15, whiteSpace: "pre-wrap" }}
          >
            {workoutNotes}
          </Typography>
        ) : null}
        <MenuRow
          icon={<MonitorWeightOutlined />}
          label="Bodyweight"
          detail={bodyweightKg === null ? "Not set" : `${bodyweightKg} kg`}
          onClick={() => setSheet("bodyweight")}
        />
        <MenuRow
          icon={<FormatListNumberedRounded />}
          label="Exercises and order"
          onClick={() => setSheet("exercises")}
        />
        <MenuRow
          icon={<AddRounded />}
          label="Add an exercise"
          onClick={() => setSheet("add")}
        />
        {viewedEntry ? (
          <MenuRow
            icon={<DeleteOutlineRounded />}
            label={`Remove ${viewedEntry.name}`}
            onClick={() => setSheet("remove")}
          />
        ) : null}
        <MenuRow
          icon={<PlaylistAddRounded />}
          label="Save as a new workout"
          onClick={() => setSheet("save")}
        />
        <MenuRow
          icon={<StopCircleOutlined />}
          label="End early"
          detail="Partial, abort or skip"
          onClick={() => setSheet("end")}
        />
        {activeEntry ? (
          <Button
            variant="contained"
            fullWidth
            sx={{ mt: 4, flexShrink: 0 }}
            onClick={() => {
              setViewedEntryId(null);
              setIsFinishing(true);
              closeSheet();
            }}
          >
            Finish workout
          </Button>
        ) : null}
      </Sheet>

      <Sheet
        open={sheet === "bodyweight"}
        title="Bodyweight"
        onClose={closeSheet}
      >
        <BodyweightForm
          initialValue={String(bodyweightKg ?? currentBodyweightKg ?? "")}
          isPending={isPending}
          onSave={(value) =>
            run(
              actions.updateBodyweight,
              { sessionId, bodyweightKg: value },
              { onSuccess: closeSheet },
            )
          }
        />
      </Sheet>

      <Sheet
        open={sheet === "exercises"}
        title="Exercises"
        onClose={closeSheet}
      >
        {entries.slice(0, Math.max(activeIndex, 0)).map((entry) => (
          <MenuRow
            key={entry.id}
            label={entry.name}
            detail={`${entry.sets.length} sets`}
            onClick={() => {
              setViewedEntryId(entry.id);
              closeSheet();
            }}
          />
        ))}
        {activeIndex >= 0 ? (
          <PlannedExerciseOrderList
            key={entries.map((entry) => entry.id).join(":")}
            entries={entries.slice(activeIndex)}
            isSaving={isPending}
            onSelect={(entryId) => {
              setViewedEntryId(entryId);
              closeSheet();
            }}
            onReorder={(entryId, onError) =>
              run(
                async (formData) => {
                  const result = await actions.reorder(formData);
                  if (result.error) {
                    onError();
                  }
                  return result;
                },
                { sessionId, entryId },
              )
            }
          />
        ) : null}
        <Button
          variant="outlined"
          startIcon={<AddRounded />}
          onClick={() => setSheet("add")}
          fullWidth
          sx={{ mt: 4, flexShrink: 0 }}
        >
          Add an exercise
        </Button>
      </Sheet>

      <Sheet
        open={sheet === "add"}
        title="Add an exercise"
        onClose={closeSheet}
      >
        <ExercisePickerForm
          initialExercises={exerciseOptions}
          isAdding={isPending}
          onAdd={(exercise) =>
            run(
              actions.addExercise,
              { sessionId, exerciseId: exercise.id },
              {
                onSuccess: () => {
                  closeSheet();
                  notify({
                    severity: "success",
                    text: `${exercise.name} added at the end.`,
                  });
                },
              },
            )
          }
        />
      </Sheet>

      <Sheet
        open={sheet === "remove" && viewedEntry !== null}
        title={`Remove ${viewedEntry?.name ?? "exercise"}?`}
        onClose={closeSheet}
      >
        <Typography color="text.secondary" sx={{ px: 1, pb: 4, fontSize: 16 }}>
          {viewedEntry && viewedEntry.sets.length > 0
            ? `This also deletes the ${viewedEntry.sets.length === 1 ? "set" : `${viewedEntry.sets.length} sets`} you logged for it today.`
            : "It is removed from this workout only."}
        </Typography>
        <Box sx={{ display: "flex", gap: 2.5 }}>
          <Button variant="outlined" onClick={closeSheet} sx={{ flex: 1 }}>
            Keep it
          </Button>
          <Button
            variant="contained"
            loading={isPending}
            sx={{ flex: 1 }}
            onClick={() =>
              viewedEntry
                ? run(
                    actions.removeExercise,
                    { sessionId, entryId: viewedEntry.id },
                    {
                      onSuccess: () => {
                        setViewedEntryId(null);
                        closeSheet();
                      },
                    },
                  )
                : undefined
            }
          >
            Remove
          </Button>
        </Box>
      </Sheet>

      <Sheet
        open={sheet === "save"}
        title="Save as a new workout"
        onClose={closeSheet}
      >
        <SaveWorkoutForm
          initialName={suggestedWorkoutName}
          isPending={isPending}
          onSave={(name) =>
            run(
              actions.saveAsWorkout,
              { sessionId, name },
              { onSuccess: closeSheet },
            )
          }
        />
      </Sheet>

      <Sheet open={sheet === "end"} title="End early" onClose={closeSheet}>
        <MenuRow
          label="Finish partial workout"
          detail="Counts what you did"
          disabled={isPending}
          onClick={() => endWorkout("partial")}
        />
        <MenuRow
          label="Abort workout"
          detail="Stopped, sets are kept"
          disabled={isPending}
          onClick={() => endWorkout("aborted")}
        />
        <MenuRow
          label="Skip workout"
          detail="Only without logged sets"
          disabled={isPending}
          onClick={() => endWorkout("skipped")}
        />
      </Sheet>

      <Snackbar
        open={isNoticeOpen}
        autoHideDuration={notice?.severity === "error" ? 8000 : 3000}
        onClose={(_event, reason) => {
          if (reason !== "clickaway") {
            setIsNoticeOpen(false);
          }
        }}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
        sx={{
          top: "max(6px, env(safe-area-inset-top)) !important",
        }}
      >
        <Alert
          severity={notice?.severity ?? "success"}
          icon={false}
          onClose={() => setIsNoticeOpen(false)}
          sx={{
            width: "100%",
            alignItems: "center",
            borderRadius: "14px",
            border: `1px solid ${notice?.severity === "error" ? "#ffb4b4" : night.line}`,
            bgcolor: night.sheet,
            color: night.text,
            fontSize: 15,
          }}
        >
          {notice?.text}
        </Alert>
      </Snackbar>
    </ThemeProvider>
  );
}
