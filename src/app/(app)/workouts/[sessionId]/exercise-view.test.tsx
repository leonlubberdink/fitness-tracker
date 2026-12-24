import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ExerciseView, type WorkoutScreenEntry } from "./exercise-view";

const recordedSet = {
  id: "set-1",
  reps: 6,
  weight: 60,
  rir: null,
  setType: "working" as const,
  repsBasis: null,
};

const entry: WorkoutScreenEntry = {
  id: "entry-1",
  name: "Bench press",
  category: "Push",
  unit: "kg",
  setsReps: "2 x 5-8",
  restTime: "2 min",
  notes: null,
  nextLoadRecommendation: null,
  previousSets: [
    { reps: 7, weight: 60 },
    { reps: 6, weight: 60 },
  ],
  previousRecommendation: "increase",
  sets: [],
};

function renderView(
  overrides: Partial<Parameters<typeof ExerciseView>[0]> = {},
) {
  const actions = {
    createSet: vi.fn().mockResolvedValue({}),
    updateSet: vi.fn().mockResolvedValue({}),
    removeSet: vi.fn().mockResolvedValue({}),
    advance: vi.fn().mockResolvedValue({}),
    complete: vi.fn().mockResolvedValue({}),
  };
  const notify = vi.fn();

  render(
    <ExerciseView
      sessionId="session-1"
      entry={entry}
      isActive
      activeName={entry.name}
      nextName="Row"
      needsBodyweight={false}
      isFinishing={false}
      onCancelFinish={vi.fn()}
      onBackToActive={vi.fn()}
      onLogged={vi.fn()}
      onAddBodyweight={vi.fn()}
      notify={notify}
      actions={actions}
      {...overrides}
    />,
  );

  return { actions, notify };
}

function submittedValues(action: ReturnType<typeof vi.fn>) {
  return Object.fromEntries(action.mock.calls[0][0] as FormData);
}

describe("ExerciseView", () => {
  it("starts from last time and logs the set with one tap", async () => {
    const user = userEvent.setup();
    const { actions } = renderView();

    expect(screen.getByText(/Last time 60 kg × 7, 6/)).toBeVisible();
    expect(screen.getByText(/go heavier/)).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Log set 1" }));

    await waitFor(() => expect(actions.createSet).toHaveBeenCalledTimes(1));
    expect(submittedValues(actions.createSet)).toEqual({
      sessionId: "session-1",
      entryId: "entry-1",
      weight: "60",
      reps: "7",
      setType: "working",
      repsBasis: "",
      rir: "",
    });
  });

  it("accepts a decimal comma and optional reps left", async () => {
    const user = userEvent.setup();
    const { actions } = renderView();
    const weight = screen.getByRole("textbox", { name: "Weight, kg" });

    await user.clear(weight);
    await user.type(weight, "62,5");
    await user.click(screen.getByRole("button", { name: "2 reps left" }));
    await user.click(screen.getByRole("button", { name: "Log set 1" }));

    await waitFor(() => expect(actions.createSet).toHaveBeenCalledTimes(1));
    expect(submittedValues(actions.createSet)).toMatchObject({
      weight: "62.5",
      rir: "2",
    });
  });

  it("keeps the entered values and shows the reason when saving fails", async () => {
    const user = userEvent.setup();
    const { actions, notify } = renderView();
    actions.createSet.mockResolvedValue({ error: "Reps must be at least 1." });
    const reps = screen.getByRole("textbox", { name: "Reps" });

    await user.clear(reps);
    await user.type(reps, "0");
    await user.click(screen.getByRole("button", { name: "Log set 1" }));

    await waitFor(() => expect(notify).toHaveBeenCalled());
    expect(JSON.stringify(notify.mock.lastCall)).toContain(
      "Reps must be at least 1.",
    );
    expect(reps).toHaveValue("0");
  });

  it("asks about next time after the planned sets, then moves on", async () => {
    const user = userEvent.setup();
    const { actions } = renderView({
      entry: { ...entry, sets: [recordedSet, { ...recordedSet, id: "set-2" }] },
    });

    expect(
      screen.getByRole("heading", { name: "What about next time?" }),
    ).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Heavier" }));

    await waitFor(() => expect(actions.advance).toHaveBeenCalledTimes(1));
    expect(submittedValues(actions.advance)).toEqual({
      sessionId: "session-1",
      nextLoadRecommendation: "increase",
    });
  });

  it("does not count warm-ups towards the planned sets", () => {
    renderView({
      entry: {
        ...entry,
        sets: [{ ...recordedSet, setType: "warmup" }, recordedSet],
      },
    });

    expect(screen.getByRole("button", { name: "Log set 3" })).toBeVisible();
  });

  it("lets a bodyweight exercise be passed without a bodyweight", async () => {
    const user = userEvent.setup();
    const { actions } = renderView({ needsBodyweight: true });

    expect(
      screen.getByRole("button", { name: "Add bodyweight" }),
    ).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Next" }));

    await waitFor(() => expect(actions.advance).toHaveBeenCalledTimes(1));
  });

  it("finishes the workout from the last exercise after a choice", async () => {
    const user = userEvent.setup();
    const { actions } = renderView({
      nextName: null,
      entry: { ...entry, sets: [recordedSet] },
    });

    await user.click(screen.getByRole("button", { name: "Finish" }));

    const finish = screen.getByRole("button", { name: "Finish workout" });
    expect(finish).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Same" }));
    await user.click(finish);

    await waitFor(() => expect(actions.complete).toHaveBeenCalledTimes(1));
    expect(submittedValues(actions.complete)).toMatchObject({
      outcome: "completed",
      nextLoadRecommendation: "keep",
    });
  });
});
