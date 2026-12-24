"use client";

import { useState } from "react";

import AddRounded from "@mui/icons-material/AddRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import MoreHorizRounded from "@mui/icons-material/MoreHorizRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { ConfirmSheet } from "@/components/app/ConfirmSheet";
import { MenuRow } from "@/components/app/MenuRow";
import { cardSx, NightPage } from "@/components/app/NightPage";
import { useNotices } from "@/components/app/notices";
import { Sheet } from "@/components/app/Sheet";
import { useServerAction } from "@/components/app/use-server-action";
import { saveCompletedWorkoutAsTemplateAction } from "@/features/workout-templates/actions";
import { deleteCompletedWorkoutSessionAction } from "@/features/workouts/actions";
import { night } from "@/nightTheme";

type SessionScreenProps = {
  id: string;
  name: string;
  date: string;
  /** "19:32 to 20:50 · 18 sets · bodyweight 79 kg" */
  facts: string;
  /** The suggested name when it is saved as a workout. */
  newWorkoutName: string;
  exercises: {
    id: string;
    name: string;
    isSkipped: boolean;
    sets: { id: string; text: string; detail: string }[];
  }[];
};

export function SessionScreen({
  id,
  name,
  date,
  facts,
  newWorkoutName,
  exercises,
}: SessionScreenProps) {
  const { notify, bar } = useNotices();
  const { isPending, run } = useServerAction(notify);
  const [sheet, setSheet] = useState<"menu" | "save" | "delete" | null>(null);
  const [workoutName, setWorkoutName] = useState(newWorkoutName.slice(0, 80));
  const closeSheet = () => setSheet(null);

  return (
    <NightPage
      title={name}
      subtitle={date}
      back={{ href: "/history", label: "Back to your history" }}
      notices={bar}
      actions={
        <IconButton
          aria-label="Save as workout or delete"
          onClick={() => setSheet("menu")}
        >
          <MoreHorizRounded />
        </IconButton>
      }
    >
      <Typography color="text.secondary" sx={{ px: 0.5, fontSize: 15 }}>
        {facts}
      </Typography>

      <Box
        component="ol"
        aria-label="Exercises"
        sx={{ ...cardSx, m: 0, px: 4, py: 0.5, listStyle: "none" }}
      >
        {exercises.map((exercise) => (
          <Box
            component="li"
            key={exercise.id}
            sx={{
              py: 3.25,
              "& + &": { borderTop: `1px solid ${night.line}` },
            }}
          >
            <Typography
              component="h2"
              sx={{ fontSize: 16, fontWeight: 650, overflowWrap: "anywhere" }}
            >
              {exercise.name}
            </Typography>
            {exercise.sets.length > 0 ? (
              <Box
                component="ol"
                aria-label={`Sets of ${exercise.name}`}
                sx={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                  gap: 2,
                  m: 0,
                  mt: 2,
                  p: 0,
                  listStyle: "none",
                }}
              >
                {exercise.sets.map((set) => (
                  <Box
                    component="li"
                    key={set.id}
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      minHeight: 36,
                      px: 1,
                      py: 1,
                      borderRadius: "10px",
                      bgcolor: night.control,
                      fontSize: 15,
                      fontWeight: 550,
                      textAlign: "center",
                    }}
                  >
                    {set.text}
                    {set.detail ? (
                      <Box
                        component="span"
                        sx={{
                          color: night.muted,
                          fontSize: 12,
                          fontWeight: 400,
                        }}
                      >
                        {set.detail}
                      </Box>
                    ) : null}
                  </Box>
                ))}
              </Box>
            ) : (
              <Typography color="text.secondary" sx={{ fontSize: 14 }}>
                {exercise.isSkipped ? "Skipped" : "No sets"}
              </Typography>
            )}
          </Box>
        ))}
      </Box>

      <Sheet open={sheet === "menu"} title={name} onClose={closeSheet}>
        <MenuRow
          icon={<AddRounded />}
          label="Save as a new workout"
          onClick={() => setSheet("save")}
        />
        <MenuRow
          icon={<DeleteOutlineRounded />}
          label="Delete from history"
          onClick={() => setSheet("delete")}
        />
      </Sheet>

      <Sheet
        open={sheet === "save"}
        title="Save as a new workout"
        onClose={closeSheet}
      >
        <Box
          component="form"
          onSubmit={(event) => {
            event.preventDefault();
            run(
              saveCompletedWorkoutAsTemplateAction,
              { sessionId: id, name: workoutName },
              { onSuccess: closeSheet },
            );
          }}
          sx={{ display: "flex", flexDirection: "column", gap: 4, pt: 2 }}
        >
          <TextField
            label="Name"
            value={workoutName}
            onChange={(event) => setWorkoutName(event.target.value)}
            slotProps={{ htmlInput: { maxLength: 80, autoComplete: "off" } }}
            required
            fullWidth
          />
          <Button type="submit" variant="contained" loading={isPending}>
            Save workout
          </Button>
        </Box>
      </Sheet>

      <ConfirmSheet
        open={sheet === "delete"}
        title="Delete this workout?"
        text="Its sets also disappear from your stats. This cannot be undone."
        confirmLabel="Delete"
        isPending={isPending}
        onClose={closeSheet}
        onConfirm={() =>
          run(
            deleteCompletedWorkoutSessionAction,
            { sessionId: id },
            { onSuccess: closeSheet },
          )
        }
      />
    </NightPage>
  );
}
