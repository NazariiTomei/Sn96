import { DashboardShell } from "@/components/dashboard-shell";
import { fetchDashboard } from "@/lib/server-dashboard";
import type { DashboardPayload } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  let initialData: DashboardPayload | null = null;
  let initialError: string | null = null;

  try {
    initialData = await fetchDashboard();
  } catch (error) {
    initialError = error instanceof Error ? error.message : String(error);
  }

  return <DashboardShell initialData={initialData} initialError={initialError} />;
}
