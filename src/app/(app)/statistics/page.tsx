import { requireUser } from "@/features/auth/session";
import { getStatisticsPageData } from "@/features/statistics/queries";

import { StatsScreen } from "./stats-screen";

type StatisticsPageProps = {
  searchParams: Promise<{ exercise?: string }>;
};

export default async function StatisticsPage({
  searchParams,
}: StatisticsPageProps) {
  const user = await requireUser();
  const { exercise } = await searchParams;
  const statistics = await getStatisticsPageData(user.id, {
    exerciseKey: exercise?.trim() || null,
    range: "12w",
  });

  return (
    <StatsScreen
      hasCompletedWorkouts={statistics.hasCompletedWorkouts}
      exerciseOptions={statistics.exerciseOptions}
      exercise={statistics.selectedExercise}
      weeks={statistics.weeklyTrend}
      bodyweights={statistics.bodyweightTrend}
    />
  );
}
