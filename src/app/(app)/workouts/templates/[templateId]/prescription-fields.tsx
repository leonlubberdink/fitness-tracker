"use client";

import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";

export type Prescription = {
  setsReps: string;
  restTime: string;
  notes: string;
};

export function isCompletePrescription(prescription: Prescription) {
  return (
    prescription.setsReps.trim() !== "" && prescription.restTime.trim() !== ""
  );
}

export function PrescriptionFields({
  value,
  onChange,
}: {
  value: Prescription;
  onChange: (value: Prescription) => void;
}) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 3.5,
        "& > :last-child": { gridColumn: "1 / -1" },
      }}
    >
      <TextField
        label="Sets × reps"
        value={value.setsReps}
        onChange={(event) =>
          onChange({ ...value, setsReps: event.target.value })
        }
        placeholder="4 x 6-8"
        slotProps={{ htmlInput: { maxLength: 80, autoComplete: "off" } }}
        required
      />
      <TextField
        label="Rest"
        value={value.restTime}
        onChange={(event) =>
          onChange({ ...value, restTime: event.target.value })
        }
        placeholder="2-3 min"
        slotProps={{ htmlInput: { maxLength: 40, autoComplete: "off" } }}
        required
      />
      <TextField
        label="Note"
        value={value.notes}
        onChange={(event) => onChange({ ...value, notes: event.target.value })}
        slotProps={{ htmlInput: { maxLength: 240, autoComplete: "off" } }}
        multiline
      />
    </Box>
  );
}
