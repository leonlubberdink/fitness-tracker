import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { StatsScreen } from "./stats-screen";

const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/statistics",
  useRouter: () => ({ replace: replaceMock }),
  useSearchParams: () => new URLSearchParams(),
  unstable_rethrow: () => {},
}));

vi.mock("@mui/x-charts", () => ({
  BarChart: () => <div data-testid="bar-chart" />,
  LineChart: () => <div data-testid="line-chart" />,
}));

const exerciseOptions = [
  {
    key: "bench-press",
    label: "Bench Press",
    category: "Push",
    unit: "kg" as const,
    sessionCount: 2,
  },
  {
    key: "snapshot:barbell row",
    label: "Barbell Row",
    category: "Pull",
    unit: "kg" as const,
    sessionCount: 1,
  },
];

const exercise = {
  exerciseKey: "bench-press",
  exerciseLabel: "Bench Press",
  category: "Push",
  unit: "kg" as const,
  chartMetric: "load" as const,
  chartMetricLabel: "Heaviest set",
  points: [
    {
      performedOn: "2025-01-06",
      sessionId: "session-1",
      shortLabel: "6 Jan",
      tooltipLabel: "6 Jan · 80 kg · 5 reps",
      value: 80,
    },
    {
      performedOn: "2025-01-13",
      sessionId: "session-2",
      shortLabel: "13 Jan",
      tooltipLabel: "13 Jan · 85 kg · 5 reps",
      value: 85,
    },
  ],
  details: [
    {
      sessionId: "session-2",
      performedOn: "2025-01-13",
      bestSetLabel: "85 kg · 5 reps",
      chartValue: 85,
      totalSets: 4,
      volumeKg: 1600,
    },
  ],
};

const weeks = [
  {
    shortLabel: "13 Jan",
    volumeKg: 1600,
    weekStart: "2025-01-13",
    workoutCount: 1,
  },
];

describe("StatsScreen", () => {
  beforeEach(() => replaceMock.mockReset());

  it("puts the best result first and lists every workout on request", async () => {
    const user = userEvent.setup();
    render(
      <StatsScreen
        hasCompletedWorkouts
        exerciseOptions={exerciseOptions}
        exercise={exercise}
        weeks={weeks}
        bodyweights={[]}
      />,
    );

    expect(screen.getByText("85 kg")).toBeVisible();
    expect(screen.getByText("Heaviest set, 5 kg up in 12 weeks")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "See every workout" }));

    expect(
      await screen.findByRole("cell", { name: "85 kg · 5 reps" }),
    ).toBeInTheDocument();
  });

  it("switches exercise without scrolling the page", async () => {
    const user = userEvent.setup();
    render(
      <StatsScreen
        hasCompletedWorkouts
        exerciseOptions={exerciseOptions}
        exercise={exercise}
        weeks={weeks}
        bodyweights={[]}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: /choose another exercise$/ }),
    );
    await user.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: /^Barbell Row/,
      }),
    );

    expect(replaceMock).toHaveBeenCalledExactlyOnceWith(
      "/statistics?exercise=snapshot%3Abarbell%20row",
      { scroll: false },
    );
  });

  it("says why there is nothing to show", () => {
    render(
      <StatsScreen
        hasCompletedWorkouts={false}
        exerciseOptions={[]}
        exercise={null}
        weeks={[]}
        bodyweights={[]}
      />,
    );

    expect(
      screen.getByText("Your progress appears here after your first workout."),
    ).toBeVisible();
  });
});
