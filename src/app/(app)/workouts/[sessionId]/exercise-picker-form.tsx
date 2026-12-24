"use client";

import { useEffect, useState } from "react";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { type ExerciseUnit } from "@/lib/exercise-units";
import { night } from "@/nightTheme";

export type ExerciseOption = {
  id: string;
  name: string;
  categories: string[];
  category: string;
  defaultUnit: ExerciseUnit;
};

type ExerciseSearchResponse = {
  exercises: ExerciseOption[];
};

type ExercisePickerFormProps = {
  initialExercises: ExerciseOption[];
  isAdding: boolean;
  onAdd: (exercise: ExerciseOption) => void;
};

export function ExercisePickerForm({
  initialExercises,
  isAdding,
  onAdd,
}: ExercisePickerFormProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<ExerciseOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const normalizedQuery = searchQuery.trim();
  const visibleResults =
    normalizedQuery.length === 0 ? initialExercises : results;

  useEffect(() => {
    if (normalizedQuery.length === 0) {
      return;
    }

    const abortController = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const response = await fetch(
          `/api/exercises/search?q=${encodeURIComponent(normalizedQuery)}`,
          {
            signal: abortController.signal,
          },
        );

        if (!response.ok) {
          throw new Error("Search request failed.");
        }

        const data = (await response.json()) as ExerciseSearchResponse;
        setResults(data.exercises);
      } catch (error) {
        if (abortController.signal.aborted) {
          return;
        }

        setResults([]);
        setErrorMessage(
          error instanceof Error ? error.message : "Search request failed.",
        );
      } finally {
        if (!abortController.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 200);

    return () => {
      abortController.abort();
      window.clearTimeout(timeoutId);
    };
  }, [normalizedQuery]);

  function handleSearchChange(value: string) {
    setSearchQuery(value);
    setErrorMessage("");

    if (value.trim().length === 0) {
      setIsLoading(false);
      setResults([]);
    }
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: 0, pt: 2 }}>
      <TextField
        label="Search"
        type="search"
        value={searchQuery}
        onChange={(event) => handleSearchChange(event.target.value)}
        slotProps={{
          input: {
            endAdornment: isLoading ? <CircularProgress size={18} /> : null,
          },
        }}
        fullWidth
      />

      {/* A fixed height keeps the sheet still while results change. */}
      <Box sx={{ height: "52dvh", overflowY: "auto", mt: 2 }}>
        {errorMessage ? (
          <Alert severity="error" variant="outlined">
            {errorMessage}
          </Alert>
        ) : visibleResults.length === 0 ? (
          <Typography color="text.secondary" sx={{ px: 1, py: 4 }}>
            {isLoading ? "Searching" : "No exercises found."}
          </Typography>
        ) : (
          <List disablePadding>
            {visibleResults.map((exercise) => (
              <ListItemButton
                key={exercise.id}
                disabled={isAdding}
                onClick={() => onAdd(exercise)}
                sx={{
                  minHeight: 54,
                  px: 1,
                  gap: 3,
                  borderBottom: `1px solid ${night.line}`,
                }}
              >
                <ListItemText
                  primary={exercise.name}
                  slotProps={{ primary: { sx: { fontWeight: 550 } } }}
                />
                <Typography color="text.secondary" sx={{ fontSize: 14 }}>
                  {exercise.category}
                </Typography>
              </ListItemButton>
            ))}
          </List>
        )}
      </Box>
    </Box>
  );
}
