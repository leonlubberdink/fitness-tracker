import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@hello-pangea/dnd", async () => {
  const React = await import("react");

  return {
    DragDropContext({
      children,
      onDragEnd,
    }: {
      children: ReactNode;
      onDragEnd: (result: {
        destination: { droppableId: string; index: number };
        draggableId: string;
        mode: string;
        reason: string;
        source: { droppableId: string; index: number };
        type: string;
      }) => void;
    }) {
      return React.createElement(
        React.Fragment,
        null,
        children,
        React.createElement(
          "button",
          {
            onClick: () =>
              onDragEnd({
                destination: {
                  droppableId: "planned-exercise-order",
                  index: 1,
                },
                draggableId: "entry-current",
                mode: "FLUID",
                reason: "DROP",
                source: {
                  droppableId: "planned-exercise-order",
                  index: 0,
                },
                type: "DEFAULT",
              }),
            type: "button",
          },
          "Move current down",
        ),
      );
    },
    Draggable({
      children,
      draggableId,
      index,
      isDragDisabled,
    }: {
      children: (
        provided: {
          draggableProps: { style: undefined };
          dragHandleProps: Record<string, never>;
          innerRef: () => void;
        },
        snapshot: { isDragging: boolean },
      ) => ReactNode;
      draggableId: string;
      index: number;
      isDragDisabled: boolean;
    }) {
      return React.createElement(
        "div",
        {
          "data-disabled": String(isDragDisabled),
          "data-draggable-id": draggableId,
          "data-index": String(index),
        },
        children(
          {
            draggableProps: { style: undefined },
            dragHandleProps: {},
            innerRef: () => undefined,
          },
          { isDragging: false },
        ),
      );
    },
    Droppable({
      children,
    }: {
      children: (provided: {
        droppableProps: Record<string, never>;
        innerRef: () => void;
        placeholder: null;
      }) => ReactNode;
    }) {
      return children({
        droppableProps: {},
        innerRef: () => undefined,
        placeholder: null,
      });
    },
  };
});

import { PlannedExerciseOrderList } from "./planned-exercise-order-list";

describe("PlannedExerciseOrderList", () => {
  const entries = [
    { id: "entry-current", name: "Bench press" },
    { id: "entry-next", name: "Row" },
    { id: "entry-later", name: "Squat" },
  ];

  function getRenderedOrder(container: HTMLElement) {
    return Array.from(container.querySelectorAll("[data-draggable-id]")).map(
      (element) => element.getAttribute("data-draggable-id"),
    );
  }

  it("labels only the first item as current and opens the tapped one", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(
      <PlannedExerciseOrderList
        entries={entries}
        isSaving={false}
        onSelect={onSelect}
        onReorder={vi.fn()}
      />,
    );

    expect(screen.getAllByText("Current")).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "Row" }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith("entry-next");
  });

  it("reports the new order, and restores the old one when saving fails", async () => {
    const user = userEvent.setup();
    const onReorder = vi.fn();

    const { container } = render(
      <PlannedExerciseOrderList
        entries={entries}
        isSaving={false}
        onSelect={vi.fn()}
        onReorder={onReorder}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Move current down" }));

    const nextOrder = ["entry-next", "entry-current", "entry-later"];
    expect(onReorder).toHaveBeenCalledExactlyOnceWith(
      nextOrder,
      expect.any(Function),
    );
    expect(getRenderedOrder(container)).toEqual(nextOrder);

    act(() => onReorder.mock.calls[0][1]());

    expect(getRenderedOrder(container)).toEqual([
      "entry-current",
      "entry-next",
      "entry-later",
    ]);
  });
});
