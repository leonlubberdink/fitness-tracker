import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ExerciseFinder, type ExerciseItem } from "./exercise-finder";

const exercises: ExerciseItem[] = [
  {
    id: "exercise-1",
    name: "Bench Press",
    categories: ["Push", "Upper"],
    category: "Push, Upper",
    defaultUnit: "kg",
  },
  {
    id: "exercise-2",
    name: "Pull Up",
    categories: ["Pull", "Upper"],
    category: "Pull, Upper",
    defaultUnit: "bodyweight",
  },
];

function renderFinder(items = exercises) {
  const onSelect = vi.fn();
  const view = render(
    <ExerciseFinder
      exercises={items}
      emptyText="Nothing here yet."
      onSelect={onSelect}
      listSx={{}}
    />,
  );

  return { onSelect, ...view };
}

describe("ExerciseFinder", () => {
  it("searches from the first letter and selects a match", async () => {
    const user = userEvent.setup();
    const { onSelect } = renderFinder();

    await user.type(
      screen.getByRole("searchbox", { name: "Search exercises" }),
      "b",
    );

    expect(screen.queryByText("Pull Up")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Bench Press/ }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(exercises[0]);
  });

  it("filters by one category and back to all", async () => {
    const user = userEvent.setup();
    renderFinder();

    await user.click(screen.getByRole("button", { name: "Pull" }));

    expect(screen.getByText("Pull Up")).toBeVisible();
    expect(screen.queryByText("Bench Press")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "All" }));

    expect(screen.getByText("Bench Press")).toBeVisible();
  });

  it("names the unit only when it is not weight", () => {
    renderFinder();

    expect(screen.getByText("Push, Upper")).toBeVisible();
    expect(screen.getByText("Pull, Upper · bodyweight")).toBeVisible();
  });

  it("tells an empty library apart from a search without matches", async () => {
    const user = userEvent.setup();
    const { unmount } = renderFinder([]);

    expect(screen.getByText("Nothing here yet.")).toBeVisible();
    unmount();
    renderFinder();
    await user.type(
      screen.getByRole("searchbox", { name: "Search exercises" }),
      "squat",
    );

    expect(screen.getByText("No exercises found.")).toBeVisible();
  });
});
