import { PlanView } from "../plan-view";

type PlanPageProps = {
  params: Promise<{ planId: string }>;
};

export default async function PlanPage({ params }: PlanPageProps) {
  const { planId } = await params;

  return <PlanView planId={planId} />;
}
