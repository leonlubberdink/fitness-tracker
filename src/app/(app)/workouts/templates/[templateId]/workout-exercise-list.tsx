"use client";

import { useEffect, useOptimistic, useRef, useState } from "react";

import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import DragIndicatorRounded from "@mui/icons-material/DragIndicatorRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import {
  DragDropContext,
  Draggable,
  Droppable,
  type DropResult,
} from "@hello-pangea/dnd";

import { cardSx } from "@/components/app/NightPage";
import { night } from "@/night";

import {
  isCompletePrescription,
  PrescriptionFields,
  type Prescription,
} from "./prescription-fields";

export type WorkoutExercise = Prescription & { id: string; name: string };

type WorkoutExerciseListProps = {
  exercises: WorkoutExercise[];
  onReorder: (exerciseIds: string[], optimistic: () => void) => void;
  onSave: (exerciseId: string, prescription: Prescription) => void;
  onRemove: (exerciseId: string, optimistic: () => void) => void;
};

/** Drag to reorder, tap an exercise to change it in place. */
export function WorkoutExerciseList({
  exercises,
  onReorder,
  onSave,
  onRemove,
}: WorkoutExerciseListProps) {
  const [shownExercises, setShownExercises] = useOptimistic(exercises);
  const [openId, setOpenId] = useState<string | null>(null);

  function handleDragEnd({ destination, source }: DropResult) {
    if (!destination || destination.index === source.index) {
      return;
    }

    const nextExercises = [...shownExercises];
    const [moved] = nextExercises.splice(source.index, 1);
    nextExercises.splice(destination.index, 0, moved);
    onReorder(
      nextExercises.map((exercise) => exercise.id),
      () => setShownExercises(nextExercises),
    );
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <Droppable droppableId="workout-exercises">
        {(droppable) => (
          <Box
            component="ol"
            aria-label="Exercises"
            ref={droppable.innerRef}
            {...droppable.droppableProps}
            sx={{ ...cardSx, m: 0, p: 0, listStyle: "none" }}
          >
            {shownExercises.map((exercise, index) => {
              const isOpen = exercise.id === openId;

              return (
                <Draggable
                  key={exercise.id}
                  draggableId={exercise.id}
                  index={index}
                  isDragDisabled={shownExercises.length < 2}
                  // The handle is a button, which is blocked from dragging by default.
                  disableInteractiveElementBlocking
                >
                  {(draggable, snapshot) => (
                    <Box
                      component="li"
                      ref={draggable.innerRef}
                      {...draggable.draggableProps}
                      style={draggable.draggableProps.style}
                      sx={{
                        px: 4,
                        borderTop: index > 0 ? "1px solid" : 0,
                        borderColor: night.line,
                        borderRadius: snapshot.isDragging ? "14px" : 0,
                        bgcolor: snapshot.isDragging
                          ? night.control
                          : "transparent",
                      }}
                    >
                      <Box
                        sx={{ display: "flex", alignItems: "center", py: 1.5 }}
                      >
                        <IconButton
                          {...draggable.dragHandleProps}
                          aria-label={`Reorder ${exercise.name}`}
                          disabled={shownExercises.length < 2}
                          sx={{
                            ml: -3,
                            color: night.muted,
                            cursor: "grab",
                            touchAction: "none",
                          }}
                        >
                          <DragIndicatorRounded fontSize="small" />
                        </IconButton>
                        <ButtonBase
                          type="button"
                          aria-label={`Edit ${exercise.name}`}
                          aria-expanded={isOpen}
                          onClick={() => setOpenId(isOpen ? null : exercise.id)}
                          sx={{
                            flex: 1,
                            minWidth: 0,
                            minHeight: 52,
                            py: 1,
                            flexDirection: "column",
                            alignItems: "flex-start",
                            textAlign: "left",
                            overflowWrap: "anywhere",
                            "&.Mui-focusVisible": {
                              outline: `2px solid ${night.accent}`,
                            },
                          }}
                        >
                          <Box
                            component="span"
                            sx={{ fontSize: 16, fontWeight: 600 }}
                          >
                            {exercise.name}
                          </Box>
                          {isOpen ? null : <Summary exercise={exercise} />}
                        </ButtonBase>
                        {isOpen ? (
                          <IconButton
                            aria-label={`Remove ${exercise.name}`}
                            onClick={() =>
                              onRemove(exercise.id, () =>
                                setShownExercises(
                                  shownExercises.filter(
                                    ({ id }) => id !== exercise.id,
                                  ),
                                ),
                              )
                            }
                            sx={{ mr: -2.5, color: night.muted }}
                          >
                            <DeleteOutlineRounded fontSize="small" />
                          </IconButton>
                        ) : null}
                      </Box>
                      {isOpen ? (
                        <PrescriptionEditor
                          initialValue={exercise}
                          onSave={(prescription) =>
                            onSave(exercise.id, prescription)
                          }
                        />
                      ) : null}
                    </Box>
                  )}
                </Draggable>
              );
            })}
            {droppable.placeholder}
          </Box>
        )}
      </Droppable>
    </DragDropContext>
  );
}

function Summary({ exercise }: { exercise: WorkoutExercise }) {
  const isComplete = isCompletePrescription(exercise);

  return (
    <>
      <Box
        component="span"
        sx={{
          mt: 0.5,
          color: isComplete ? night.muted : night.accent,
          fontSize: 14,
        }}
      >
        {isComplete
          ? `${exercise.setsReps} · rest ${exercise.restTime}`
          : "Add sets and rest"}
      </Box>
      {exercise.notes ? (
        <Box component="span" sx={{ color: night.muted, fontSize: 14 }}>
          {exercise.notes}
        </Box>
      ) : null}
    </>
  );
}

/** Saves by itself: shortly after typing, and when a field or the row closes. */
function PrescriptionEditor({
  initialValue: { setsReps, restTime, notes },
  onSave,
}: {
  initialValue: Prescription;
  onSave: (prescription: Prescription) => void;
}) {
  const [value, setValue] = useState<Prescription>({
    setsReps,
    restTime,
    notes,
  });
  const flushRef = useRef(() => {});
  const savedRef = useRef(value);

  useEffect(() => {
    flushRef.current = () => {
      const isChanged = value !== savedRef.current;

      if (isChanged && isCompletePrescription(value)) {
        savedRef.current = value;
        onSave(value);
      }
    };
  });

  useEffect(() => {
    const timeoutId = window.setTimeout(() => flushRef.current(), 800);
    return () => window.clearTimeout(timeoutId);
  }, [value]);

  useEffect(() => () => flushRef.current(), []);

  return (
    <Box onBlur={() => flushRef.current()} sx={{ pt: 1.5, pb: 4 }}>
      <PrescriptionFields value={value} onChange={setValue} />
    </Box>
  );
}
