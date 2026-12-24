"use client";

import { useState } from "react";

import AddRounded from "@mui/icons-material/AddRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import NextLink from "@/components/app/NextLink";
import { cardSx, NightPage } from "@/components/app/NightPage";
import { useNotices } from "@/components/app/notices";
import { Sheet } from "@/components/app/Sheet";
import { useServerAction } from "@/components/app/use-server-action";
import {
  createWorkoutTemplateAction,
  startWorkoutFromTemplateAction,
} from "@/features/workout-templates/actions";
import { night } from "@/nightTheme";

type WorkoutListItem = {
  id: string;
  name: string;
  exerciseNames: string[];
  isReady: boolean;
};

export function WorkoutsScreen({ workouts }: { workouts: WorkoutListItem[] }) {
  const { notify, bar } = useNotices();
  const { isPending, run } = useServerAction(notify);
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState("");

  return (
    <NightPage
      title="Library"
      hasTabs
      notices={bar}
      actions={
        <IconButton
          aria-label="New workout"
          onClick={() => setIsCreating(true)}
          sx={{ borderRadius: "14px", bgcolor: night.control }}
        >
          <AddRounded />
        </IconButton>
      }
    >
      <Box
        component="ul"
        aria-label="Workouts"
        sx={{ ...cardSx, m: 0, px: 4, py: 0.5, listStyle: "none" }}
      >
        {workouts.length === 0 ? (
          <Typography component="li" color="text.secondary" sx={{ py: 4 }}>
            No workouts yet. Add your first one with +.
          </Typography>
        ) : (
          workouts.map((workout) => (
            <Box
              component="li"
              key={workout.id}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 3,
                "& + &": { borderTop: `1px solid ${night.line}` },
              }}
            >
              <Box
                component={NextLink}
                href={`/workouts/templates/${workout.id}`}
                aria-label={`Edit ${workout.name}`}
                sx={{
                  flex: 1,
                  minWidth: 0,
                  py: 4,
                  color: night.text,
                  overflowWrap: "anywhere",
                  "&:focus-visible": { outline: `2px solid ${night.accent}` },
                }}
              >
                <Box
                  component="span"
                  sx={{
                    display: "block",
                    fontSize: 20,
                    fontWeight: 650,
                    letterSpacing: "-0.02em",
                  }}
                >
                  {workout.name}
                </Box>
                <Box
                  component="span"
                  sx={{
                    display: "block",
                    mt: 1,
                    color: night.muted,
                    fontSize: 14,
                    lineHeight: 1.45,
                  }}
                >
                  {workout.exerciseNames.join(", ") || "No exercises yet"}
                </Box>
                {workout.exerciseNames.length > 0 && !workout.isReady ? (
                  <Box
                    component="span"
                    sx={{
                      display: "block",
                      mt: 1,
                      color: night.accent,
                      fontSize: 14,
                    }}
                  >
                    Sets or rest missing
                  </Box>
                ) : null}
              </Box>
              {workout.isReady ? (
                <IconButton
                  aria-label={`Start ${workout.name}`}
                  disabled={isPending}
                  onClick={() =>
                    run(startWorkoutFromTemplateAction, {
                      templateId: workout.id,
                    })
                  }
                  sx={{
                    width: 50,
                    height: 50,
                    "&, &:hover, &.Mui-disabled": {
                      bgcolor: night.accent,
                      color: night.onAccent,
                    },
                    "&.Mui-disabled": { opacity: 0.5 },
                  }}
                >
                  <PlayArrowRounded sx={{ fontSize: 28 }} />
                </IconButton>
              ) : (
                <ChevronRightRounded sx={{ color: night.muted }} />
              )}
            </Box>
          ))
        )}
      </Box>

      <Sheet
        open={isCreating}
        title="New workout"
        onClose={() => setIsCreating(false)}
      >
        <Box
          component="form"
          onSubmit={(event) => {
            event.preventDefault();
            run(createWorkoutTemplateAction, { name });
          }}
          sx={{ display: "flex", flexDirection: "column", gap: 4, pt: 2 }}
        >
          <TextField
            autoFocus
            label="Name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            slotProps={{ htmlInput: { maxLength: 80, autoComplete: "off" } }}
            required
            fullWidth
          />
          <Button type="submit" variant="contained" loading={isPending}>
            Create workout
          </Button>
        </Box>
      </Sheet>
    </NightPage>
  );
}
