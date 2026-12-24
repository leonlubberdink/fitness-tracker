"use client";

import { useState } from "react";

import AddRounded from "@mui/icons-material/AddRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import EditOutlined from "@mui/icons-material/EditOutlined";
import MoreHorizRounded from "@mui/icons-material/MoreHorizRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";

import {
  ExerciseFinder,
  type ExerciseItem,
} from "@/app/(app)/exercises/exercise-finder";
import { ConfirmSheet } from "@/components/app/ConfirmSheet";
import { MenuRow } from "@/components/app/MenuRow";
import NextLink from "@/components/app/NextLink";
import { NightPage } from "@/components/app/NightPage";
import { useNotices } from "@/components/app/notices";
import { Sheet } from "@/components/app/Sheet";
import { useServerAction } from "@/components/app/use-server-action";
import {
  addTemplateExerciseAction,
  deleteWorkoutTemplateAction,
  removeTemplateExerciseAction,
  reorderTemplateExercisesAction,
  startWorkoutFromTemplateAction,
  updateTemplateExercisePrescriptionAction,
  updateWorkoutTemplateDetailsAction,
} from "@/features/workout-templates/actions";

import { PrescriptionFields, type Prescription } from "./prescription-fields";
import {
  WorkoutExerciseList,
  type WorkoutExercise,
} from "./workout-exercise-list";

type WorkoutEditorProps = {
  workout: {
    id: string;
    name: string;
    description: string;
    isReady: boolean;
    exercises: WorkoutExercise[];
  };
  /** The exercises that are not in this workout yet. */
  exerciseOptions: ExerciseItem[];
};

type SheetName = "menu" | "details" | "delete" | "pick" | "add";

export function WorkoutEditor({
  workout,
  exerciseOptions,
}: WorkoutEditorProps) {
  const { notify, bar } = useNotices();
  const { isPending, run } = useServerAction(notify);
  // Fields save while you go on, so that must not block any button.
  const { run: save } = useServerAction(notify);
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [picked, setPicked] = useState<ExerciseItem | null>(null);
  const templateId = workout.id;
  const lastExercise = workout.exercises.at(-1);
  const closeSheet = () => setSheet(null);

  return (
    <NightPage
      title={workout.name}
      subtitle={workout.description || undefined}
      back={{ href: "/workouts", label: "Back to your workouts" }}
      notices={bar}
      actions={
        <IconButton
          aria-label="Edit or delete workout"
          onClick={() => setSheet("menu")}
        >
          <MoreHorizRounded />
        </IconButton>
      }
      footer={
        <Button
          variant="contained"
          disabled={!workout.isReady}
          loading={isPending && sheet === null}
          onClick={() => run(startWorkoutFromTemplateAction, { templateId })}
          fullWidth
        >
          Start {workout.name}
        </Button>
      }
    >
      {workout.exercises.length > 0 ? (
        <WorkoutExerciseList
          exercises={workout.exercises}
          onReorder={(templateExerciseId, optimistic) =>
            save(
              reorderTemplateExercisesAction,
              { templateId, templateExerciseId },
              { optimistic },
            )
          }
          onSave={(templateExerciseId, prescription) =>
            save(updateTemplateExercisePrescriptionAction, {
              templateId,
              templateExerciseId,
              ...prescription,
            })
          }
          onRemove={(templateExerciseId, optimistic) =>
            save(
              removeTemplateExerciseAction,
              { templateId, templateExerciseId },
              { optimistic },
            )
          }
        />
      ) : null}

      <Button
        variant="outlined"
        startIcon={<AddRounded />}
        onClick={() => setSheet("pick")}
      >
        Add exercise
      </Button>

      <Sheet open={sheet === "menu"} title={workout.name} onClose={closeSheet}>
        <MenuRow
          icon={<EditOutlined />}
          label="Edit name and note"
          onClick={() => setSheet("details")}
        />
        <MenuRow
          icon={<DeleteOutlineRounded />}
          label="Delete workout"
          onClick={() => setSheet("delete")}
        />
      </Sheet>

      <Sheet
        open={sheet === "details"}
        title="Edit workout"
        onClose={closeSheet}
      >
        <DetailsForm
          name={workout.name}
          description={workout.description}
          isPending={isPending}
          onSubmit={(fields) =>
            run(
              updateWorkoutTemplateDetailsAction,
              { templateId, ...fields },
              { onSuccess: closeSheet },
            )
          }
        />
      </Sheet>

      <ConfirmSheet
        open={sheet === "delete"}
        title={`Delete ${workout.name}?`}
        text="This cannot be undone. Workouts you already did stay in your history."
        confirmLabel="Delete"
        isPending={isPending}
        onClose={closeSheet}
        onConfirm={() =>
          run(
            deleteWorkoutTemplateAction,
            { templateId },
            { onSuccess: closeSheet },
          )
        }
      />

      <Sheet open={sheet === "pick"} title="Add exercise" onClose={closeSheet}>
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 3,
            minHeight: 0,
            pt: 2,
          }}
        >
          <ExerciseFinder
            exercises={exerciseOptions}
            emptyText="Every exercise in your library is already in this workout."
            onSelect={(exercise) => {
              setPicked(exercise);
              setSheet("add");
            }}
            // A fixed height keeps the sheet still while results change.
            listSx={{ height: "48dvh", px: 1, overflowY: "auto" }}
          />
          <Button
            component={NextLink}
            href="/exercises"
            variant="outlined"
            sx={{ flexShrink: 0 }}
          >
            Manage exercises
          </Button>
        </Box>
      </Sheet>

      <Sheet
        open={sheet === "add"}
        title={picked?.name ?? ""}
        onClose={closeSheet}
      >
        {picked ? (
          <AddExerciseForm
            key={picked.id}
            // Most exercises of a workout share these, so start from the last.
            initialValue={{
              setsReps: lastExercise?.setsReps ?? "",
              restTime: lastExercise?.restTime ?? "",
              notes: "",
            }}
            isPending={isPending}
            onSubmit={(prescription) =>
              run(
                addTemplateExerciseAction,
                { templateId, exerciseId: picked.id, ...prescription },
                { onSuccess: closeSheet },
              )
            }
          />
        ) : null}
      </Sheet>
    </NightPage>
  );
}

const formSx = {
  display: "flex",
  flexDirection: "column",
  gap: 4,
  pt: 2,
} as const;

function AddExerciseForm({
  initialValue,
  isPending,
  onSubmit,
}: {
  initialValue: Prescription;
  isPending: boolean;
  onSubmit: (prescription: Prescription) => void;
}) {
  const [prescription, setPrescription] = useState(initialValue);

  return (
    <Box
      component="form"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(prescription);
      }}
      sx={formSx}
    >
      <PrescriptionFields value={prescription} onChange={setPrescription} />
      <Button type="submit" variant="contained" loading={isPending}>
        Add to workout
      </Button>
    </Box>
  );
}

function DetailsForm({
  name: initialName,
  description: initialDescription,
  isPending,
  onSubmit,
}: {
  name: string;
  description: string;
  isPending: boolean;
  onSubmit: (fields: { name: string; description: string }) => void;
}) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);

  return (
    <Box
      component="form"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ name, description });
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
        label="Note"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        multiline
        minRows={2}
        maxRows={8}
        fullWidth
      />
      <Button type="submit" variant="contained" loading={isPending}>
        Save
      </Button>
    </Box>
  );
}
