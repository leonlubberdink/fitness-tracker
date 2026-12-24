"use client";

import { useState } from "react";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";

import { selectWorkoutInputValueOnFocus } from "@/app/(app)/workouts/[sessionId]/numeric-input-behavior";
import { normalizeDecimal } from "@/features/workouts/set-format";

export function BodyweightForm({
  initialValue,
  isPending = false,
  onSave,
}: {
  initialValue: string;
  isPending?: boolean;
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
