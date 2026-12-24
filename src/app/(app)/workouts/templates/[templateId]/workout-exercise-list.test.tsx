import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  WorkoutExerciseList,
  type WorkoutExercise,
} from "./workout-exercise-list";

const bench: WorkoutExercise = {
  id: "exercise-1",
  name: "Bench Press",
  setsReps: "4 x 4-6",
  restTime: "2-3 min",
  notes: "",
};

function renderList(exercise = bench) {
  const onSave = vi.fn();
  render(
    <WorkoutExerciseList
      exercises={[exercise]}
      onReorder={vi.fn()}
      onSave={onSave}
      onRemove={vi.fn()}
    />,
  );

  return onSave;
}

describe("WorkoutExerciseList", () => {
  it("saves a changed exercise when its row closes", async () => {
    const user = userEvent.setup();
    const onSave = renderList();
    const row = screen.getByRole("button", { name: "Edit Bench Press" });

    expect(screen.getByText("4 x 4-6 · rest 2-3 min")).toBeVisible();

    await user.click(row);
    await user.type(screen.getByLabelText("Note"), "Pause");
    await user.click(row);

    expect(onSave).toHaveBeenLastCalledWith("exercise-1", {
      setsReps: "4 x 4-6",
      restTime: "2-3 min",
      notes: "Pause",
    });
    expect(screen.queryByLabelText("Note")).not.toBeInTheDocument();
  });

  it("does not save without a change", async () => {
    const user = userEvent.setup();
    const onSave = renderList();
    const row = screen.getByRole("button", { name: "Edit Bench Press" });

    await user.click(row);
    await user.click(row);

    expect(onSave).not.toHaveBeenCalled();
  });

  it("asks for missing sets and rest, and saves only when both are there", async () => {
    const user = userEvent.setup();
    const onSave = renderList({ ...bench, setsReps: "", restTime: "" });

    expect(screen.getByText("Add sets and rest")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Edit Bench Press" }));
    await user.type(screen.getByLabelText(/^Sets/), "3 x 8");
    await user.tab();

    expect(onSave).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/^Rest/), "1 min");
    await user.tab();

    expect(onSave).toHaveBeenLastCalledWith("exercise-1", {
      setsReps: "3 x 8",
      restTime: "1 min",
      notes: "",
    });
  });
});
