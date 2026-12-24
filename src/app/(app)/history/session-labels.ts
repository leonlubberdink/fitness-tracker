/** Only an unusual ending is worth naming; the rest is simply done. */
export function getEndingLabel(status: string | null) {
  switch (status) {
    case "partial":
      return "Partly done";
    case "aborted":
      return "Stopped";
    case "skipped":
      return "Skipped";
    default:
      return null;
  }
}

export function formatSetCount(count: number) {
  return `${count} ${count === 1 ? "set" : "sets"}`;
}

export function formatDuration(startedAt: Date, endedAt: Date | null) {
  const minutes = endedAt
    ? Math.round((endedAt.getTime() - startedAt.getTime()) / 60_000)
    : 0;

  return minutes > 0 ? `${minutes} min` : null;
}
