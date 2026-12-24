import { requireUser } from "@/features/auth/session";
import { getWorkoutHistoryForUser } from "@/features/workouts/queries";
import { formatDateForDisplay, getTodayDateKey } from "@/lib/date";

import { HistoryScreen } from "./history-screen";
import {
  formatDuration,
  formatSetCount,
  getEndingLabel,
} from "./session-labels";

export default async function HistoryPage() {
  const user = await requireUser();
  const sessions = await getWorkoutHistoryForUser(user.id);
  const currentYear = getTodayDateKey(user.timeZone).slice(0, 4);

  return (
    <HistoryScreen
      sessions={sessions.map((session) => {
        // Calendar dates have no time zone, so they are formatted as UTC.
        const format = (options: Intl.DateTimeFormatOptions) =>
          formatDateForDisplay(session.performedOn, "UTC", options);

        return {
          id: session.id,
          month: format({
            month: "long",
            year: session.performedOn.startsWith(currentYear)
              ? undefined
              : "numeric",
          }),
          weekday: format({ weekday: "short" }),
          day: format({ day: "numeric" }),
          name: session.name,
          detail: [
            formatSetCount(session.setCount),
            formatDuration(session.startedAt, session.endedAt),
          ]
            .filter(Boolean)
            .join(" · "),
          ending: getEndingLabel(session.status),
        };
      })}
    />
  );
}
