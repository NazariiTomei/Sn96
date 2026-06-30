import { DashboardPayload } from "@/lib/dashboard";

const ROUTER_URL = (process.env.ROUTER_URL ?? "http://127.0.0.1:18080").replace(/\/+$/, "");

const publicLogContent = [
  "Public log view is disabled.",
  "",
  "This dashboard exposes read-only subnet 96 health, miner, slot, lease, receipt, and GPU status.",
  "Router logs and management APIs remain private on the VPS.",
].join("\n");

function securityHeaders(): HeadersInit {
  return {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  };
}

export function publicLogPayload() {
  return {
    name: "public-dashboard",
    lines: 0,
    content: publicLogContent,
    checked_at: new Date().toISOString(),
  };
}

export function toPublicDashboard(payload: DashboardPayload): DashboardPayload {
  return {
    ...payload,
    logs: {
      default: "public-dashboard",
      files: ["public-dashboard"],
    },
    public_dashboard: {
      mode: "read_only",
      logs: "disabled",
      management_api: "private",
      served_at: new Date().toISOString(),
    },
  };
}

export async function fetchDashboard(): Promise<DashboardPayload> {
  const response = await fetch(`${ROUTER_URL}/v1/dashboard`, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "User-Agent": "aliqi-next-dashboard/1.0",
    },
  });

  if (!response.ok) {
    throw new Error(`Router dashboard returned HTTP ${response.status}`);
  }

  const payload = (await response.json()) as DashboardPayload;
  return toPublicDashboard(payload);
}

export async function fetchRouterHealth() {
  const response = await fetch(`${ROUTER_URL}/health`, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "User-Agent": "aliqi-next-dashboard/1.0",
    },
  });

  if (!response.ok) {
    throw new Error(`Router health returned HTTP ${response.status}`);
  }

  return response.json();
}

export async function dashboardResponse(): Promise<Response> {
  try {
    return Response.json(await fetchDashboard(), { headers: securityHeaders() });
  } catch (error) {
    return Response.json(
      {
        error: "upstream_unavailable",
        message: error instanceof Error ? error.message : String(error),
        checked_at: new Date().toISOString(),
      },
      { status: 502, headers: securityHeaders() },
    );
  }
}

export async function healthResponse(): Promise<Response> {
  try {
    return Response.json(
      {
        status: "ok",
        public_dashboard: "ok",
        router: await fetchRouterHealth(),
        checked_at: new Date().toISOString(),
      },
      { headers: securityHeaders() },
    );
  } catch (error) {
    return Response.json(
      {
        status: "error",
        public_dashboard: "ok",
        upstream_error: error instanceof Error ? error.message : String(error),
        checked_at: new Date().toISOString(),
      },
      { status: 502, headers: securityHeaders() },
    );
  }
}

export function logResponse(): Response {
  return Response.json(publicLogPayload(), { headers: securityHeaders() });
}
