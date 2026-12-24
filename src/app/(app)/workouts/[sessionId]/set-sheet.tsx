"use client";

import { useState } from "react";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";

import type { ExerciseUnit } from "@/lib/exercise-units";
import type { RepsBasis, SetType } from "@/lib/training-metadata";
import { night } from "@/nightTheme";

import { ChoiceButton, RepsLeft, SetSteppers } from "./controls";

export type SetDetails = {
  setType: SetType | null;
  repsBasis: RepsBasis | null;
};

export type SetValues = SetDetails & {
  weight: string;
  reps: string;
  rir: number | null;
};

const captionSx = {
  display: "block",
  mb: 2,
  fontSize: 14,
  color: night.muted,
} as const;

export function SetDetailFields({
  value,
  onChange,
}: {
  value: SetDetails;
  onChange: (value: SetDetails) => void;
}) {
  const setTypes = [
    ["working", "Working set"],
    ["warmup", "Warm-up"],
  ] as const;
  const repsBases = [
    ["total", "Total"],
    ["per_side", "Per side"],
  ] as const;

  return (
    <>
      <Box role="group" aria-label="Set type">
        <Box component="span" sx={captionSx}>
          Set type
        </Box>
        <Box sx={{ display: "flex", gap: 2 }}>
          {setTypes.map(([setType, label]) => (
            <ChoiceButton
              key={setType}
              height={48}
              selected={value.setType === setType}
              onClick={() => onChange({ ...value, setType })}
            >
              {label}
            </ChoiceButton>
          ))}
        </Box>
      </Box>
      <Box role="group" aria-label="Reps counted, optional">
        <Box component="span" sx={captionSx}>
          Reps counted (optional)
        </Box>
        <Box sx={{ display: "flex", gap: 2 }}>
          {repsBases.map(([repsBasis, label]) => (
            <ChoiceButton
              key={repsBasis}
              height={48}
              selected={value.repsBasis === repsBasis}
              onClick={() =>
                onChange({
                  ...value,
                  repsBasis: value.repsBasis === repsBasis ? null : repsBasis,
                })
              }
            >
              {label}
            </ChoiceButton>
          ))}
        </Box>
      </Box>
    </>
  );
}

export function SetEditor({
  unit,
  initialValues,
  canDelete,
  isPending,
  onSave,
  onDelete,
}: {
  unit: ExerciseUnit;
  initialValues: SetValues;
  canDelete: boolean;
  isPending: boolean;
  onSave: (values: SetValues) => void;
  onDelete: () => void;
}) {
  const [values, setValues] = useState(initialValues);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4.5 }}>
      <SetSteppers
        unit={unit}
        weight={values.weight}
        reps={values.reps}
        onWeightChange={(weight) => setValues({ ...values, weight })}
        onRepsChange={(reps) => setValues({ ...values, reps })}
      />
      {values.setType === "working" ? (
        <RepsLeft
          value={values.rir}
          onChange={(rir) => setValues({ ...values, rir })}
        />
      ) : null}
      <SetDetailFields
        value={values}
        onChange={(details) =>
          setValues({
            ...values,
            ...details,
            rir: details.setType === "working" ? values.rir : null,
          })
        }
      />
      <Box sx={{ display: "flex", gap: 2.5 }}>
        {canDelete ? (
          <Button
            type="button"
            variant="outlined"
            disabled={isPending}
            onClick={onDelete}
            sx={{ px: 5 }}
          >
            Delete
          </Button>
        ) : null}
        <Button
          type="button"
          variant="contained"
          loading={isPending}
          onClick={() => onSave(values)}
          sx={{ flex: 1 }}
        >
          Save set
        </Button>
      </Box>
    </Box>
  );
}
