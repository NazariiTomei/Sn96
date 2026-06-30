export type JsonMap = Record<string, unknown>;

export type StatusTone = "good" | "warn" | "bad" | "info" | "muted";

export interface Health {
  status?: string;
  healthy_gpus?: number;
  total_gpus?: number;
  healthy_slots?: number;
  total_slots?: number;
  dispatch_queue_length?: number;
}

export interface Epoch {
  status?: string;
  current_block?: number;
  current_epoch_number?: number;
  blocks_into_epoch?: number;
  epoch_blocks?: number;
  remaining_blocks?: number;
  remaining_seconds?: number;
  next_epoch_number?: number;
  estimated_next_epoch_at?: string;
  error?: string | null;
}

export interface Verathos {
  proxy_connected?: boolean;
  epoch_number?: number;
  checked_at?: string;
  error?: string | null;
  network?: {
    total_miners?: number;
    healthy_miners?: number;
    total_models?: number;
    total_validators?: number;
    organic_requests?: number;
    organic_tokens?: number;
  };
}

export interface MinerRow {
  miner_id?: string;
  hotkey?: string;
  hotkey_ss58?: string;
  coldkey?: string;
  chain_status?: string;
  chain_running?: boolean;
  chain_registered?: boolean;
  chain_healthy?: boolean;
  chain_uid?: number | null;
  status?: string;
  score?: number | null;
  score_source?: string;
  verathos_rows?: number;
  verathos_requests?: number;
  verathos_tokens?: number;
  healthy_slots?: number;
  total_slots?: number;
  ports?: number[];
  request_count?: number;
  success_count?: number;
  failure_count?: number;
  live_request_count?: number;
  live_success_count?: number;
  live_failure_count?: number;
  count_source?: string;
  supervised_slots?: number;
  external_slots?: number;
  restarting_slots?: number;
  process_issue_slots?: number;
}

export interface SlotRow {
  miner_id?: string;
  hotkey?: string;
  coldkey?: string;
  slot_id?: string;
  slot_index?: number;
  host?: string;
  port?: number;
  url?: string;
  public_url?: string | null;
  healthy?: boolean;
  last_seen?: string | null;
  last_error?: string | null;
  request_count?: number;
  success_count?: number;
  failure_count?: number;
  live_request_count?: number;
  live_success_count?: number;
  live_failure_count?: number;
  count_source?: string;
  verathos_score?: number | null;
  verathos_healthy?: boolean | null;
  verathos_rows?: number;
  verathos_requests?: number;
  verathos_tokens?: number;
  verathos_consecutive_failures?: number;
  process_status?: string;
  process_pid?: number | null;
  process_managed_by_supervisor?: boolean;
  process_external_active?: boolean;
  process_restart_count?: number;
  process_next_restart_seconds?: number | null;
  process_last_error?: string | null;
}

export interface GpuRow {
  gpu_id?: string;
  status?: string;
  score?: number;
  healthy?: boolean;
  active_jobs?: number;
  max_jobs?: number;
  router_inflight?: number;
  free_jobs?: number;
  gpu_name?: string;
  model?: string;
  provider?: string;
  instance_id?: string;
  memory_total_mb?: number | null;
  memory_used_mb?: number | null;
  memory_free_mb?: number | null;
  memory_used_percent?: number | null;
  utilization_gpu_percent?: number | null;
  temperature_gpu_c?: number | null;
  metrics_source?: string;
  metrics_error?: string | null;
  kv_pool_tokens?: number | null;
  kv_used_tokens?: number | null;
  kv_free_tokens?: number | null;
  kv_utilization_pct?: number | null;
  success_count?: number;
  failure_count?: number;
  worker_completed_jobs?: number;
  worker_failed_jobs?: number;
  worker_stats_available?: boolean;
  cooldown_seconds?: number;
  last_seen?: string | null;
  last_error?: string | null;
  url?: string;
}

export interface LeaseSlot {
  active?: boolean;
  due?: boolean;
  endpoint?: string;
  expires_at_iso?: string;
  max_context_len?: number;
  model?: string;
  model_index?: number;
  next_renew_at_iso?: string;
  quant?: string;
  registered?: boolean;
  remaining_seconds?: number;
  slot_id?: string;
  slot_index?: number;
}

export interface LeaseWatcher {
  status?: string;
  running?: boolean;
  hotkey?: string;
  model_id?: string;
  quant?: string;
  uid?: number;
  slot_count?: number;
  matched_slots?: number;
  due_count?: number;
  min_remaining_seconds?: number;
  next_check_at_iso?: string;
  next_renew_at_iso?: string;
  last_error?: string | null;
  warnings?: string[];
  slots?: LeaseSlot[];
  watchers?: Array<LeaseWatcher & { balance_tao?: number; evm_registered?: boolean }>;
}

export interface ReceiptSlot {
  slot_id?: string;
  slot_index?: number;
  miner_id?: string;
  endpoint?: string;
  expected_model_index?: number;
  total_receipts?: number;
  latest_epoch?: number;
  latest_epoch_receipts?: number;
  latest_validator_count?: number;
  latest_proof_requests?: number;
  latest_proof_passes?: number;
  latest_proof_failures?: number;
  latest_wrong_model_index?: number;
  duplicate_signatures?: number;
  cross_slot_duplicate_signatures?: number;
  last_receipt_at_iso?: string | null;
  stale?: boolean;
  last_error?: string | null;
  status?: string;
}

export interface ReceiptIntegrity {
  status?: string;
  source?: string;
  running?: boolean;
  checked_at?: string;
  slot_count?: number;
  ok_slots?: number;
  warn_slots?: number;
  bad_slots?: number;
  total_receipts?: number;
  latest_epochs?: number[];
  duplicate_signatures?: number;
  cross_slot_duplicate_signatures?: number;
  latest_proof_requests?: number;
  latest_proof_passes?: number;
  latest_proof_failures?: number;
  proof_failures?: number;
  wrong_model_index?: number;
  warnings?: string[];
  note?: string;
  slots?: ReceiptSlot[];
}

export interface SupervisorProcess {
  name?: string;
  kind?: string;
  status?: string;
  miner_id?: string | null;
  slot_index?: number | null;
  port?: number | null;
  pid?: number | null;
  pid_alive?: boolean;
  restart?: boolean;
  restart_count?: number;
  managed_by_supervisor?: boolean;
  external_active?: boolean;
  last_error?: string | null;
  next_restart_seconds?: number | null;
}

export interface Supervisor {
  status?: string;
  running?: boolean;
  pid?: number;
  pid_alive?: boolean;
  stale?: boolean;
  updated_at?: string;
  summary?: {
    down?: number;
    external?: number;
    restarting?: number;
    running?: number;
    slots?: number;
    total?: number;
  };
  topology?: JsonMap;
  processes?: SupervisorProcess[];
}

export interface DashboardPayload {
  checked_at?: string;
  health?: Health;
  verathos?: Verathos;
  epoch?: Epoch;
  topology?: JsonMap;
  supervisor?: Supervisor;
  lease_watcher?: LeaseWatcher;
  receipt_integrity?: ReceiptIntegrity;
  miners?: MinerRow[];
  slots?: SlotRow[];
  gpus?: GpuRow[];
  logs?: {
    default?: string;
    files?: string[];
  };
  public_dashboard?: JsonMap;
}

export function asArray<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : [];
}

export function numberOrZero(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

export function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

export function statusTone(status: unknown): StatusTone {
  const normalized = String(status ?? "").toLowerCase();
  if (["ok", "healthy", "active", "running", "connected", "true"].includes(normalized)) {
    return "good";
  }
  if (["warn", "warning", "stale", "due", "restarting", "degraded"].includes(normalized)) {
    return "warn";
  }
  if (["bad", "down", "error", "failed", "missing", "inactive", "false"].includes(normalized)) {
    return "bad";
  }
  if (["busy", "queued", "pending"].includes(normalized)) {
    return "info";
  }
  return "muted";
}

export function boolTone(value: boolean | null | undefined): StatusTone {
  if (value === true) return "good";
  if (value === false) return "bad";
  return "muted";
}

export function fmtInt(value: unknown): string {
  const n = numberOrZero(value);
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
}

export function fmtCompact(value: unknown): string {
  const n = numberOrZero(value);
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
}

export function fmtScore(value: unknown): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "-";
  if (Math.abs(value) < 1) return value.toFixed(2);
  return value.toFixed(0);
}

export function fmtPercent(value: unknown, digits = 0): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "-";
  return `${value.toFixed(digits)}%`;
}

export function fmtCelsius(value: unknown): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "-";
  return `${value.toFixed(0)} C`;
}

export function fmtGbFromMb(value: unknown): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "-";
  return `${(value / 1024).toFixed(value >= 10240 ? 1 : 2)} GB`;
}

export function fmtDuration(seconds: unknown): string {
  if (typeof seconds !== "number" || !Number.isFinite(seconds)) return "-";
  const safe = Math.max(0, Math.floor(seconds));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function fmtTime(value: unknown): string {
  if (typeof value !== "string" || !value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

export function fmtDateTime(value: unknown): string {
  if (typeof value !== "string" || !value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function shortId(value: unknown, size = 8): string {
  if (typeof value !== "string" || !value) return "-";
  return value.length <= size ? value : value.slice(0, size);
}

export function successRate(success: unknown, failure: unknown): number | null {
  const ok = numberOrZero(success);
  const fail = numberOrZero(failure);
  const total = ok + fail;
  if (total <= 0) return null;
  return (ok / total) * 100;
}

export function toneForPercent(value: number | null, warnBelow = 95, badBelow = 85): StatusTone {
  if (value === null) return "muted";
  if (value < badBelow) return "bad";
  if (value < warnBelow) return "warn";
  return "good";
}

export function slotStatus(slot: SlotRow): string {
  if (slot.healthy) return "ok";
  if (slot.process_status) return slot.process_status;
  return "down";
}
