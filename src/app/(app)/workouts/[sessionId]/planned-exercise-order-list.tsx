"use client";

import { useState } from "react";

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

import { night } from "@/nightTheme";

type PlannedExerciseItem = {
  id: string;
  name: string;
};

type PlannedExerciseOrderListProps = {
  /** The current exercise followed by the upcoming ones. */
  entries: PlannedExerciseItem[];
  isSaving: boolean;
  onSelect: (entryId: string) => void;
  onReorder: (entryIds: string[], onError: () => void) => void;
};

function reorderItems<T>(items: T[], startIndex: number, endIndex: number) {
  const nextItems = [...items];
  const [movedItem] = nextItems.splice(startIndex, 1);

  nextItems.splice(endIndex, 0, movedItem);

  return nextItems;
}

export function PlannedExerciseOrderList({
  entries,
  isSaving,
  onSelect,
  onReorder,
}: PlannedExerciseOrderListProps) {
  const [orderedEntries, setOrderedEntries] = useState(entries);
  const canReorder = orderedEntries.length > 1 && !isSaving;

  function handleDragEnd({ destination, source }: DropResult) {
    if (!destination || destination.index === source.index) {
      return;
    }

    const nextEntries = reorderItems(
      orderedEntries,
      source.index,
      destination.index,
    );

    setOrderedEntries(nextEntries);
    onReorder(
      nextEntries.map((entry) => entry.id),
      () => setOrderedEntries(orderedEntries),
    );
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <Droppable droppableId="planned-exercise-order">
        {(droppableProvided) => (
          <div
            ref={droppableProvided.innerRef}
            {...droppableProvided.droppableProps}
          >
            {orderedEntries.map((entry, index) => (
              <Draggable
                key={entry.id}
                draggableId={entry.id}
                index={index}
                isDragDisabled={!canReorder}
                // The handle is a button, which is blocked from dragging by default.
                disableInteractiveElementBlocking
              >
                {(draggableProvided, draggableSnapshot) => (
                  <Box
                    ref={draggableProvided.innerRef}
                    {...draggableProvided.draggableProps}
                    style={draggableProvided.draggableProps.style}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      minHeight: 56,
                      borderBottom: `1px solid ${night.line}`,
                      bgcolor: draggableSnapshot.isDragging
                        ? night.control
                        : night.sheet,
                    }}
                  >
                    <ButtonBase
                      type="button"
                      onClick={() => onSelect(entry.id)}
                      sx={{
                        flex: 1,
                        minWidth: 0,
                        minHeight: 56,
                        gap: 3,
                        px: 1,
                        justifyContent: "flex-start",
                        fontSize: 17,
                        fontWeight: 550,
                        textAlign: "left",
                      }}
                    >
                      <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
                        {entry.name}
                      </Box>
                      {index === 0 ? (
                        <Box
                          component="span"
                          sx={{ color: night.accent, fontSize: 15 }}
                        >
                          Current
                        </Box>
                      ) : null}
                    </ButtonBase>
                    <IconButton
                      {...draggableProvided.dragHandleProps}
                      aria-label={`Reorder ${entry.name}`}
                      disabled={!canReorder}
                      sx={{
                        color: "text.secondary",
                        cursor: canReorder ? "grab" : "default",
                        touchAction: "none",
                      }}
                    >
                      <DragIndicatorRounded fontSize="small" />
                    </IconButton>
                  </Box>
                )}
              </Draggable>
            ))}
            {droppableProvided.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
}
