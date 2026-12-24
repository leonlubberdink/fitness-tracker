import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

import { TodayScreen, type TodayScreenProps } from "./today-screen";

const props: TodayScreenProps = {
  weekday: "Thursday",
  date: "24 December",
  email: "person@example.com",
  bodyweightKg: 80,
  hero: {
    title: "Pull",
    lines: ["6 exercises, 19 sets"],
    action: { kind: "start", planId: "plan-1", planWorkoutId: "day-1" },
  },
  week: null,
  exercises: [],
  links: [],
  startAction: vi.fn().mockResolvedValue({}),
  logoutAction: vi.fn(),
};

describe("TodayScreen", () => {
  it("starts the workout with the bodyweight changed beside it", async () => {
    const user = userEvent.setup();
    const startAction = vi.fn().mockResolvedValue({});

    render(<TodayScreen {...props} startAction={startAction} />);

    await user.click(screen.getByRole("button", { name: /Bodyweight 80 kg/ }));
    const dialog = await screen.findByRole("dialog", { name: "Bodyweight" });
    const input = within(dialog).getByRole("textbox");
    await user.clear(input);
    await user.type(input, "78,4");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    await user.click(
      await screen.findByRole("button", { name: "Start workout" }),
    );

    await waitFor(() => expect(startAction).toHaveBeenCalledTimes(1));
    expect(Object.fromEntries(startAction.mock.calls[0][0])).toEqual({
      planId: "plan-1",
      planWorkoutId: "day-1",
      bodyweightKg: "78.4",
    });
  });

  it("offers only the open workout while one is in progress", () => {
    render(
      <TodayScreen
        {...props}
        hero={{
          title: "Pull",
          lines: ["Started 12:22"],
          action: {
            kind: "link",
            href: "/workouts/session-1",
            label: "Continue",
            isPrimary: true,
          },
        }}
      />,
    );

    expect(screen.getByRole("link", { name: "Continue" })).toHaveAttribute(
      "href",
      "/workouts/session-1",
    );
    expect(
      screen.queryByRole("button", { name: "Start workout" }),
    ).not.toBeInTheDocument();
  });

  it("describes each day of the week in words", () => {
    render(
      <TodayScreen
        {...props}
        week={{
          label: "Week 3 of 8",
          planHref: "/plans/plan-1",
          days: [
            { name: "Monday", workoutName: "Push", state: "done" },
            { name: "Tuesday", workoutName: null, state: "none" },
          ],
        }}
      />,
    );

    expect(
      screen.getByRole("listitem", { name: "Monday, Push, done" }),
    ).toBeVisible();
    expect(
      screen.getByRole("listitem", { name: "Tuesday, no workout" }),
    ).toBeVisible();
  });
});
