"use client";

import { useState } from "react";

import SearchRounded from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { SxProps } from "@mui/material/styles";

import type { ExerciseUnit } from "@/lib/exercise-units";
import { night } from "@/nightTheme";

export type ExerciseItem = {
  id: string;
  name: string;
  categories: string[];
  category: string;
  defaultUnit: ExerciseUnit;
};

type ExerciseFinderProps = {
  exercises: ExerciseItem[];
  emptyText: string;
  onSelect: (exercise: ExerciseItem) => void;
  /** Styles the box around the results. */
  listSx: SxProps;
};

/** Finds one of your exercises by name or category. */
export function ExerciseFinder({
  exercises,
  emptyText,
  onSelect,
  listSx,
}: ExerciseFinderProps) {
  const [query, setQuery] = useState("");
  const [pickedCategory, setPickedCategory] = useState<string | null>(null);
  const categories = [
    ...new Set(exercises.flatMap((exercise) => exercise.categories)),
  ].sort((left, right) => left.localeCompare(right, "en"));
  // The picked category can disappear when its last exercise is changed.
  const category =
    pickedCategory && categories.includes(pickedCategory)
      ? pickedCategory
      : null;
  const normalizedQuery = query.trim().toLowerCase();
  const matches = exercises.filter(
    (exercise) =>
      (category === null || exercise.categories.includes(category)) &&
      `${exercise.name} ${exercise.category}`
        .toLowerCase()
        .includes(normalizedQuery),
  );

  return (
    <>
      <TextField
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search"
        slotProps={{
          htmlInput: { "aria-label": "Search exercises", autoComplete: "off" },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchRounded sx={{ color: night.muted }} />
              </InputAdornment>
            ),
          },
        }}
        fullWidth
      />

      {categories.length > 1 ? (
        <Box
          role="group"
          aria-label="Category"
          sx={{
            display: "flex",
            flexShrink: 0,
            gap: 2,
            // Runs to the edges, to show that there is more to scroll to.
            mx: -4,
            px: 4,
            py: 0.5,
            overflowX: "auto",
            scrollbarWidth: "none",
          }}
        >
          {[null, ...categories].map((option) => {
            const isSelected = option === category;

            return (
              <ButtonBase
                key={option ?? ""}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setPickedCategory(option)}
                sx={{
                  flexShrink: 0,
                  height: 44,
                  px: 3.75,
                  border: "1px solid",
                  borderColor: isSelected ? night.accent : night.line,
                  borderRadius: "13px",
                  bgcolor: isSelected ? night.accentSoft : "transparent",
                  color: night.text,
                  fontSize: 15,
                  fontWeight: 550,
                  "&.Mui-focusVisible": {
                    outline: `2px solid ${night.accent}`,
                  },
                }}
              >
                {option ?? "All"}
              </ButtonBase>
            );
          })}
        </Box>
      ) : null}

      <Box sx={listSx}>
        {matches.length === 0 ? (
          <Typography color="text.secondary" sx={{ py: 4 }}>
            {exercises.length === 0 ? emptyText : "No exercises found."}
          </Typography>
        ) : (
          <Box
            component="ul"
            aria-label="Exercises"
            sx={{ m: 0, p: 0, listStyle: "none" }}
          >
            {matches.map((exercise) => (
              <Box
                component="li"
                key={exercise.id}
                sx={{ "& + &": { borderTop: `1px solid ${night.line}` } }}
              >
                <ButtonBase
                  type="button"
                  onClick={() => onSelect(exercise)}
                  sx={{
                    display: "flex",
                    gap: 3,
                    width: "100%",
                    minHeight: 52,
                    py: 2,
                    fontSize: 16,
                    fontWeight: 550,
                    textAlign: "left",
                    "&.Mui-focusVisible": {
                      outline: `2px solid ${night.accent}`,
                    },
                  }}
                >
                  <Box
                    component="span"
                    sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}
                  >
                    {exercise.name}
                  </Box>
                  <Box
                    component="span"
                    sx={{
                      maxWidth: "45%",
                      color: night.muted,
                      fontSize: 14,
                      fontWeight: 400,
                      textAlign: "right",
                    }}
                  >
                    {/* Weight is the norm, so only the exceptions are named. */}
                    {exercise.defaultUnit === "kg"
                      ? exercise.category
                      : `${exercise.category} · ${exercise.defaultUnit}`}
                  </Box>
                </ButtonBase>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </>
  );
}
