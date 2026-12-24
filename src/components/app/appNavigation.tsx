import CalendarMonthRounded from "@mui/icons-material/CalendarMonthRounded";
import FitnessCenterRounded from "@mui/icons-material/FitnessCenterRounded";
import ScheduleRounded from "@mui/icons-material/ScheduleRounded";
import ShowChartRounded from "@mui/icons-material/ShowChartRounded";

type AppNavTab = {
  label: string;
  href: string;
};

export type AppNavItem = {
  value: string;
  label: string;
  href: string;
  icon: typeof ScheduleRounded;
  matches: (pathname: string) => boolean;
  /** Pages that share this item, shown as tabs at the top of each. */
  tabs?: AppNavTab[];
};

export const primaryAppNavItems: AppNavItem[] = [
  {
    value: "today",
    label: "Today",
    href: "/",
    icon: ScheduleRounded,
    matches: (pathname) => pathname === "/",
  },
  {
    value: "plan",
    label: "Plan",
    href: "/plans",
    icon: CalendarMonthRounded,
    matches: (pathname) => pathname.startsWith("/plans"),
  },
  {
    value: "library",
    label: "Library",
    href: "/workouts",
    icon: FitnessCenterRounded,
    matches: (pathname) =>
      pathname.startsWith("/workouts") || pathname.startsWith("/exercises"),
    tabs: [
      { label: "Workouts", href: "/workouts" },
      { label: "Exercises", href: "/exercises" },
    ],
  },
  {
    value: "progress",
    label: "Progress",
    href: "/history",
    icon: ShowChartRounded,
    matches: (pathname) =>
      pathname.startsWith("/history") || pathname.startsWith("/statistics"),
    tabs: [
      { label: "History", href: "/history" },
      { label: "Stats", href: "/statistics" },
    ],
  },
];

export function getPrimaryNavValue(pathname: string) {
  return (
    primaryAppNavItems.find((item) => item.matches(pathname))?.value ?? "today"
  );
}

/** The tabs of the current page, or none on a page below one of them. */
export function getPageTabs(pathname: string) {
  return (
    primaryAppNavItems.find((item) =>
      item.tabs?.some((tab) => tab.href === pathname),
    )?.tabs ?? []
  );
}
