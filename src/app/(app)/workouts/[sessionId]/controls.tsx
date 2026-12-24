"use client";

import type { ReactNode } from "react";

import AddRounded from "@mui/icons-material/AddRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import RemoveRounded from "@mui/icons-material/RemoveRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";

import { stepValue } from "@/features/workouts/set-format";
import type { ExerciseUnit } from "@/lib/exercise-units";
import { night } from "@/nightTheme";

import { selectWorkoutInputValueOnFocus } from "./numeric-input-behavior";

type StepperFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  step: number;
  min: number | null;
  inputMode: "numeric" | "decimal" | "text";
};

function StepperField({
  label,
  value,
  onChange,
  step,
  min,
  inputMode,
}: StepperFieldProps) {
  const stepButton = (direction: 1 | -1) => (
    <IconButton
      type="button"
      aria-label={`${direction === 1 ? "More" : "Less"}: ${label}`}
      onClick={() => onChange(stepValue(value, step * direction, min))}
      sx={{ color: "primary.main", height: 56, flexShrink: 0 }}
    >
      {direction === 1 ? <AddRounded /> : <RemoveRounded />}
    </IconButton>
  );

  return (
    <Box
      component="label"
      sx={{ flex: 1, minWidth: 0, display: "block", textAlign: "center" }}
    >
      <Box
        component="span"
        sx={{ display: "block", mb: 1.5, fontSize: 13, color: night.muted }}
      >
        {label}
      </Box>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          height: 60,
          borderRadius: "16px",
          bgcolor: night.control,
          "&:focus-within": { outline: `2px solid ${night.accent}` },
        }}
      >
        {stepButton(-1)}
        <Box
          component="input"
          aria-label={label}
          value={value}
          inputMode={inputMode}
          autoComplete="off"
          enterKeyHint="done"
          onChange={(event) => onChange(event.target.value)}
          onFocus={selectWorkoutInputValueOnFocus}
          sx={{
            flex: 1,
            width: 0,
            minWidth: 0,
            p: 0,
            border: 0,
            outline: 0,
            bgcolor: "transparent",
            color: night.text,
            textAlign: "center",
            fontFamily: "inherit",
            fontSize: 26,
            fontWeight: 650,
            letterSpacing: "-0.03em",
          }}
        />
        {stepButton(1)}
      </Box>
    </Box>
  );
}

const LOAD_FIELDS = {
  kg: { label: "Weight, kg", step: 2.5, min: 0, inputMode: "decimal" },
  // Assistance is a negative load, which decimal keypads cannot type.
  bodyweight: {
    label: "Added weight, kg",
    step: 2.5,
    min: null,
    inputMode: "text",
  },
  time: { label: "Seconds", step: 5, min: 1, inputMode: "numeric" },
} as const;

export function SetSteppers({
  unit,
  weight,
  reps,
  onWeightChange,
  onRepsChange,
}: {
  unit: ExerciseUnit;
  weight: string;
  reps: string;
  onWeightChange: (value: string) => void;
  onRepsChange: (value: string) => void;
}) {
  return (
    <Box sx={{ display: "flex", gap: 2.5 }}>
      <StepperField
        {...LOAD_FIELDS[unit]}
        value={weight}
        onChange={onWeightChange}
      />
      <StepperField
        label="Reps"
        value={reps}
        onChange={onRepsChange}
        step={1}
        min={1}
        inputMode="numeric"
      />
    </Box>
  );
}

export function ChoiceButton({
  selected,
  onClick,
  children,
  label,
  disabled = false,
  height = 44,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  label?: string;
  disabled?: boolean;
  height?: number;
}) {
  return (
    <ButtonBase
      type="button"
      aria-label={label}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      sx={{
        flex: 1,
        minWidth: 0,
        height,
        borderRadius: "14px",
        border: "1px solid",
        borderColor: selected ? night.accent : "transparent",
        bgcolor: selected ? night.accentSoft : night.control,
        color: night.text,
        fontSize: 16,
        fontWeight: 600,
        "&.Mui-focusVisible": { outline: `2px solid ${night.accent}` },
        "&.Mui-disabled": { opacity: 0.55 },
      }}
    >
      {children}
    </ButtonBase>
  );
}

/** Reps in reserve. Tapping the chosen number again clears it. */
export function RepsLeft({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  const options = [0, 1, 2, 3, 4, 5];

  if (value !== null && !options.includes(value)) {
    options.push(value);
  }

  return (
    <Box
      role="group"
      aria-label="Reps left, optional"
      sx={{ display: "flex", alignItems: "center", gap: 1.5 }}
    >
      <Box
        component="span"
        sx={{ width: 68, flexShrink: 0, fontSize: 13, color: night.muted }}
      >
        Reps left
        <br />
        (optional)
      </Box>
      {options.map((option) => (
        <ChoiceButton
          key={option}
          label={`${option} reps left`}
          selected={value === option}
          onClick={() => onChange(value === option ? null : option)}
        >
          {option}
        </ChoiceButton>
      ))}
    </Box>
  );
}

export function Sheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          role: "dialog",
          "aria-label": title,
          sx: {
            width: "100%",
            maxWidth: 560,
            maxHeight: "88dvh",
            mx: "auto",
            px: 4,
            pt: 3,
            pb: "max(20px, env(safe-area-inset-bottom))",
            border: 0,
            borderTop: `1px solid ${night.line}`,
            borderRadius: "26px 26px 0 0",
            bgcolor: night.sheet,
          },
        },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
        <Typography
          component="h2"
          sx={{
            flex: 1,
            px: 1,
            fontSize: 21,
            fontWeight: 650,
            letterSpacing: "-0.025em",
          }}
        >
          {title}
        </Typography>
        <IconButton aria-label="Close" onClick={onClose}>
          <CloseRounded />
        </IconButton>
      </Box>
      {children}
    </Drawer>
  );
}
