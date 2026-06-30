import { dashboardResponse } from "@/lib/server-dashboard";

export const dynamic = "force-dynamic";

export async function GET() {
  return dashboardResponse();
}
