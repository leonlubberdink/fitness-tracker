"use client";

import { useState } from "react";

import AddRounded from "@mui/icons-material/AddRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";

import { ConfirmSheet } from "@/components/app/ConfirmSheet";
import { cardSx, NightPage } from "@/components/app/NightPage";
import { useNotices } from "@/components/app/notices";
import { Sheet } from "@/components/app/Sheet";
import { useServerAction } from "@/components/app/use-server-action";
import {
  createExerciseAction,
  deleteExerciseAction,
  updateExerciseAction,
} from "@/features/exercises/actions";
import { EXERCISE_UNITS, type ExerciseUnit } from "@/lib/exercise-units";
import { night } from "@/nightTheme";

import { ExerciseFinder, type ExerciseItem } from "./exercise-finder";

const UNIT_LABELS: Record<ExerciseUnit, string> = {
  kg: "Weight (kg)",
  bodyweight: "Bodyweight",
  time: "Time (seconds)",
};

export function ExercisesScreen({ exercises }: { exercises: ExerciseItem[] }) {
  const { notify, bar } = useNotices();
  const { isPending, run } = useServerAction(notify);
  const [sheet, setSheet] = useState<"new" | "edit" | "delete" | null>(null);
  const [selected, setSelected] = useState<ExerciseItem | null>(null);
  const closeSheet = () => setSheet(null);

  return (
    <NightPage
      title="Library"
      hasTabs
      notices={bar}
      actions={
        <IconButton
          aria-label="New exercise"
          onClick={() => setSheet("new")}
          sx={{ borderRadius: "14px", bgcolor: night.control }}
        >
          <AddRounded />
        </IconButton>
      }
    >
      <ExerciseFinder
        exercises={exercises}
        emptyText="No exercises yet. Add your first one with +."
        onSelect={(exercise) => {
          setSelected(exercise);
          setSheet("edit");
        }}
        listSx={{ ...cardSx, px: 4, py: 0.5 }}
      />

      <Sheet open={sheet === "new"} title="New exercise" onClose={closeSheet}>
        <ExerciseForm
          submitLabel="Create exercise"
          isPending={isPending}
          onSubmit={(fields) =>
            run(createExerciseAction, fields, { onSuccess: closeSheet })
          }
        />
      </Sheet>

      <Sheet open={sheet === "edit"} title="Edit exercise" onClose={closeSheet}>
        {selected ? (
          <ExerciseForm
            key={selected.id}
            initialValues={selected}
            submitLabel="Save"
            isPending={isPending}
            onSubmit={(fields) =>
              run(
                updateExerciseAction,
                { exerciseId: selected.id, ...fields },
                { onSuccess: closeSheet },
              )
            }
            onDelete={() => setSheet("delete")}
          />
        ) : null}
      </Sheet>

      <ConfirmSheet
        open={sheet === "delete"}
        title={`Delete ${selected?.name}?`}
        text="Workouts you already did keep their sets."
        confirmLabel="Delete"
        isPending={isPending}
        onClose={closeSheet}
        onConfirm={() =>
          run(
            deleteExerciseAction,
            { exerciseId: selected?.id ?? "" },
            { onSuccess: closeSheet },
          )
        }
      />
    </NightPage>
  );
}

function ExerciseForm({
  initialValues,
  submitLabel,
  isPending,
  onSubmit,
  onDelete,
}: {
  initialValues?: ExerciseItem;
  submitLabel: string;
  isPending: boolean;
  onSubmit: (fields: Record<string, string>) => void;
  onDelete?: () => void;
}) {
  const [name, setName] = useState(initialValues?.name ?? "");
  const [category, setCategory] = useState(initialValues?.category ?? "");
  const [defaultUnit, setDefaultUnit] = useState<string>(
    initialValues?.defaultUnit ?? "kg",
  );

  return (
    <Box
      component="form"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ name, category, defaultUnit });
      }}
      sx={{ display: "flex", flexDirection: "column", gap: 4, pt: 2 }}
    >
      <TextField
        label="Name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        slotProps={{ htmlInput: { autoComplete: "off" } }}
        required
        fullWidth
      />
      <TextField
        label="Categories"
        value={category}
        onChange={(event) => setCategory(event.target.value)}
        placeholder="Chest, Triceps"
        helperText="Separate them with commas."
        slotProps={{ htmlInput: { autoComplete: "off" } }}
        required
        fullWidth
      />
      <TextField
        select
        label="Measured in"
        value={defaultUnit}
        onChange={(event) => setDefaultUnit(event.target.value)}
        fullWidth
      >
        {EXERCISE_UNITS.map((unit) => (
          <MenuItem key={unit} value={unit}>
            {UNIT_LABELS[unit]}
          </MenuItem>
        ))}
      </TextField>
      <Box sx={{ display: "flex", gap: 2.5 }}>
        {onDelete ? (
          <Button
            variant="outlined"
            startIcon={<DeleteOutlineRounded />}
            onClick={onDelete}
            sx={{ flex: 1 }}
          >
            Delete
          </Button>
        ) : null}
        <Button
          type="submit"
          variant="contained"
          loading={isPending}
          sx={{ flex: 1 }}
        >
          {submitLabel}
        </Button>
      </Box>
    </Box>
  );
}
