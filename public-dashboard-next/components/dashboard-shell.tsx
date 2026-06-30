"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Cpu,
  Database,
  Gauge,
  HardDrive,
  Layers3,
  Network,
  RefreshCcw,
  Search,
  Server,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import {
  asArray,
  boolTone,
  clamp,
  fmtCompact,
  fmtCelsius,
  fmtDateTime,
  fmtDuration,
  fmtGbFromMb,
  fmtInt,
  fmtPercent,
  fmtScore,
  fmtTime,
  numberOrZero,
  shortId,
  slotStatus,
  statusTone,
  successRate,
  toneForPercent,
  type DashboardPayload,
  type GpuRow,
  type LeaseSlot,
  type MinerRow,
  type ReceiptSlot,
  type SlotRow,
  type StatusTone,
  type SupervisorProcess,
} from "@/lib/dashboard";

type SectionKey = "overview" | "slots" | "leases" | "receipts" | "supervisor";

interface DashboardShellProps {
  initialData: DashboardPayload | null;
  initialError: string | null;
}

interface MetricTileProps {
  icon: LucideIcon;
  title: string;
  value: string;
  detail: string;
  tone?: StatusTone;
  meter?: number | null;
}

interface LeaseDisplaySlot extends LeaseSlot {
  hotkey?: string;
}

const sections: Array<{ key: SectionKey; label: string; icon: LucideIcon }> = [
  { key: "overview", label: "Overview", icon: Gauge },
  { key: "slots", label: "Slots", icon: Layers3 },
  { key: "leases", label: "Leases", icon: ShieldCheck },
  { key: "receipts", label: "Receipts", icon: Database },
  { key: "supervisor", label: "Supervisor", icon: Server },
];

export function DashboardShell({ initialData, initialError }: DashboardShellProps) {
  const [data, setData] = useState<DashboardPayload | null>(initialData);
  const [error, setError] = useState<string | null>(initialError);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [activeSection, setActiveSection] = useState<SectionKey>("overview");
  const [slotMiner, setSlotMiner] = useState("all");
  const [slotQuery, setSlotQuery] = useState("");

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch("/api/dashboard", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`Dashboard API returned HTTP ${response.status}`);
      }
      const nextData = (await response.json()) as DashboardPayload;
      setData(nextData);
      setError(null);
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : String(refreshError));
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!data) {
      void refresh();
    }
  }, [data, refresh]);

  useEffect(() => {
    if (!autoRefresh) return;
    const handle = window.setInterval(() => {
      void refresh();
    }, 5000);
    return () => window.clearInterval(handle);
  }, [autoRefresh, refresh]);

  const miners = useMemo(() => asArray(data?.miners), [data]);
  const slots = useMemo(() => asArray(data?.slots), [data]);
  const gpus = useMemo(() => asArray(data?.gpus), [data]);
  const receiptSlots = useMemo(() => asArray(data?.receipt_integrity?.slots), [data]);
  const supervisorProcesses = useMemo(() => asArray(data?.supervisor?.processes), [data]);
  const leaseSlots = useMemo(() => collectLeaseSlots(data), [data]);

  const totals = useMemo(() => {
    const minerSuccess = miners.reduce((sum, miner) => sum + numberOrZero(miner.success_count), 0);
    const minerFailure = miners.reduce((sum, miner) => sum + numberOrZero(miner.failure_count), 0);
    const requests = miners.reduce((sum, miner) => sum + numberOrZero(miner.request_count), 0);
    return {
      requests,
      success: minerSuccess,
      failure: minerFailure,
      rate: successRate(minerSuccess, minerFailure),
    };
  }, [miners]);

  const minerOptions = useMemo(() => {
    return ["all", ...Array.from(new Set(slots.map((slot) => slot.miner_id).filter(Boolean) as string[]))];
  }, [slots]);

  const filteredSlots = useMemo(() => {
    const query = slotQuery.trim().toLowerCase();
    return slots.filter((slot) => {
      const minerMatches = slotMiner === "all" || slot.miner_id === slotMiner;
      if (!minerMatches) return false;
      if (!query) return true;
      const haystack = [
        slot.miner_id,
        slot.hotkey,
        slot.slot_id,
        slot.slot_index,
        slot.port,
        slot.process_status,
        slot.last_error,
      ]
        .filter((item) => item !== null && item !== undefined)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [slotMiner, slotQuery, slots]);

  const health = data?.health;
  const epoch = data?.epoch;
  const verathos = data?.verathos;
  const receipt = data?.receipt_integrity;
  const lease = data?.lease_watcher;
  const supervisor = data?.supervisor;
  const primaryGpu = gpus[0];
  const healthySlots = numberOrZero(health?.healthy_slots);
  const totalSlots = numberOrZero(health?.total_slots) || slots.length;
  const healthyGpus = numberOrZero(health?.healthy_gpus);
  const totalGpus = numberOrZero(health?.total_gpus) || gpus.length;
  const slotPercent = totalSlots > 0 ? (healthySlots / totalSlots) * 100 : null;
  const gpuPercent = totalGpus > 0 ? (healthyGpus / totalGpus) * 100 : null;
  const queueLength = numberOrZero(health?.dispatch_queue_length);
  const maxGpuJobs = numberOrZero(primaryGpu?.max_jobs);

  return (
    <main className="dashboard-shell">
      <header className="topbar">
        <div className="topbar-main">
          <div className="product-mark">
            <Network size={22} aria-hidden="true" />
          </div>
          <div>
            <div className="eyebrow">Subnet 96 public monitor</div>
            <h1>Aliqi Miner Operations</h1>
            <div className="header-meta">
              <span>{primaryGpu?.gpu_name ?? "GPU worker"}</span>
              <span>{primaryGpu?.model ?? "Model pending"}</span>
              <span>Updated {fmtDateTime(data?.checked_at)}</span>
            </div>
          </div>
        </div>
        <div className="header-actions">
          <StatusPill tone={statusTone(health?.status)} label={health?.status ?? "loading"} />
          <button
            className={`toggle-button ${autoRefresh ? "is-on" : ""}`}
            type="button"
            aria-pressed={autoRefresh}
            onClick={() => setAutoRefresh((value) => !value)}
          >
            <span className="toggle-dot" />
            Auto
          </button>
          <button className="action-button" type="button" onClick={() => void refresh()} disabled={isRefreshing}>
            <RefreshCcw size={16} aria-hidden="true" className={isRefreshing ? "spin" : ""} />
            Refresh
          </button>
        </div>
      </header>

      {error ? (
        <div className="alert-banner">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <section className="metric-grid" aria-label="System metrics">
        <MetricTile
          icon={CheckCircle2}
          title="Router"
          value={health?.status ?? "loading"}
          detail={`${fmtInt(health?.dispatch_queue_length)} queued dispatches`}
          tone={statusTone(health?.status)}
        />
        <MetricTile
          icon={Gauge}
          title="Queue"
          value={fmtInt(queueLength)}
          detail={`${fmtInt(primaryGpu?.router_inflight)} inflight, ${fmtInt(primaryGpu?.free_jobs)} free GPU jobs`}
          tone={queueTone(queueLength, maxGpuJobs)}
        />
        <MetricTile
          icon={Cpu}
          title="GPU"
          value={`${healthyGpus}/${totalGpus}`}
          detail={`${primaryGpu?.provider ?? "provider"} ${primaryGpu?.instance_id ? `#${primaryGpu.instance_id}` : ""}`}
          tone={toneForPercent(gpuPercent)}
          meter={gpuPercent}
        />
        <MetricTile
          icon={Layers3}
          title="Slots"
          value={`${healthySlots}/${totalSlots}`}
          detail={`${miners.length} miners, ${fmtInt(leaseSlots.length || totalSlots)} leased endpoints`}
          tone={toneForPercent(slotPercent)}
          meter={slotPercent}
        />
        <MetricTile
          icon={Clock3}
          title="Epoch"
          value={fmtDuration(epoch?.remaining_seconds)}
          detail={`#${fmtInt(epoch?.current_epoch_number)} -> #${fmtInt(epoch?.next_epoch_number)}`}
          tone={statusTone(epoch?.status)}
          meter={epochProgress(epoch)}
        />
        <MetricTile
          icon={Database}
          title="Receipts"
          value={fmtCompact(receipt?.total_receipts)}
          detail={`${fmtInt(receipt?.latest_proof_passes)} proof passes, ${fmtInt(receipt?.latest_proof_failures)} fails`}
          tone={statusTone(receipt?.status)}
        />
        <MetricTile
          icon={Activity}
          title="Success"
          value={totals.rate === null ? "-" : fmtPercent(totals.rate, 0)}
          detail={`${fmtInt(totals.success)} ok / ${fmtInt(totals.failure)} fail`}
          tone={toneForPercent(totals.rate)}
          meter={totals.rate}
        />
      </section>

      <section className="system-strip" aria-label="GPU and network state">
        <GpuCapacity gpu={primaryGpu} />
        <NetworkSummary verathos={verathos} epoch={epoch} />
        <RuntimeSummary data={data} />
      </section>

      <nav className="section-tabs" aria-label="Dashboard sections">
        {sections.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            className={activeSection === key ? "tab-button is-active" : "tab-button"}
            type="button"
            onClick={() => setActiveSection(key)}
          >
            <Icon size={16} aria-hidden="true" />
            {label}
          </button>
        ))}
      </nav>

      {activeSection === "overview" ? (
        <div className="section-stack">
          <MinersTable miners={miners} />
          <SlotHealthGrid slots={slots} />
        </div>
      ) : null}

      {activeSection === "slots" ? (
        <section className="section-block">
          <SectionHeader
            icon={Layers3}
            title="Slots"
            detail={`${filteredSlots.length}/${slots.length} visible`}
            actions={
              <div className="filter-row">
                <div className="search-field">
                  <Search size={15} aria-hidden="true" />
                  <input
                    value={slotQuery}
                    onChange={(event) => setSlotQuery(event.target.value)}
                    placeholder="Search slot, port, miner"
                    aria-label="Search slots"
                  />
                </div>
                <select value={slotMiner} onChange={(event) => setSlotMiner(event.target.value)} aria-label="Filter slots by miner">
                  {minerOptions.map((miner) => (
                    <option key={miner} value={miner}>
                      {miner === "all" ? "All miners" : miner}
                    </option>
                  ))}
                </select>
              </div>
            }
          />
          <SlotsTable slots={filteredSlots} />
        </section>
      ) : null}

      {activeSection === "leases" ? (
        <section className="section-block">
          <SectionHeader
            icon={ShieldCheck}
            title="Leases"
            detail={`${lease?.status ?? "unknown"} · min remaining ${fmtDuration(lease?.min_remaining_seconds)}`}
          />
          <LeaseSummary lease={lease} />
          <LeaseTable slots={leaseSlots} />
        </section>
      ) : null}

      {activeSection === "receipts" ? (
        <section className="section-block">
          <SectionHeader
            icon={Database}
            title="Receipt Integrity"
            detail={`${receipt?.status ?? "unknown"} · ${fmtInt(receipt?.total_receipts)} stored receipts`}
          />
          <ReceiptSummary receipt={receipt} />
          <ReceiptTable slots={receiptSlots} />
        </section>
      ) : null}

      {activeSection === "supervisor" ? (
        <section className="section-block">
          <SectionHeader
            icon={Server}
            title="Supervisor"
            detail={`${supervisor?.status ?? "unknown"} · ${fmtInt(supervisor?.summary?.running)} running`}
          />
          <SupervisorSummary supervisor={supervisor} />
          <SupervisorTable processes={supervisorProcesses} />
        </section>
      ) : null}
    </main>
  );
}

function MetricTile({ icon: Icon, title, value, detail, tone = "muted", meter }: MetricTileProps) {
  return (
    <article className={`metric-card tone-${tone}`}>
      <div className="metric-card-head">
        <span className="metric-icon">
          <Icon size={17} aria-hidden="true" />
        </span>
        <span>{title}</span>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-detail">{detail}</div>
      {typeof meter === "number" ? <ProgressBar value={meter} tone={tone} /> : null}
    </article>
  );
}

function StatusPill({ tone, label }: { tone: StatusTone; label: string }) {
  return <span className={`status-pill tone-${tone}`}>{label}</span>;
}

function ProgressBar({ value, tone = "info" }: { value: number | null | undefined; tone?: StatusTone }) {
  const safeValue = clamp(typeof value === "number" && Number.isFinite(value) ? value : 0);
  return (
    <div className="progress-track" aria-hidden="true">
      <span className={`progress-fill tone-${tone}`} style={{ width: `${safeValue}%` }} />
    </div>
  );
}

function queueTone(queueLength: number, maxJobs: number): StatusTone {
  if (queueLength <= 0) return "good";
  const capacity = Math.max(maxJobs, 1);
  if (queueLength <= capacity * 2) return "info";
  if (queueLength <= capacity * 5) return "warn";
  return "bad";
}

function SectionHeader({
  icon: Icon,
  title,
  detail,
  actions,
}: {
  icon: LucideIcon;
  title: string;
  detail: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="section-header">
      <div className="section-title">
        <Icon size={18} aria-hidden="true" />
        <div>
          <h2>{title}</h2>
          <span>{detail}</span>
        </div>
      </div>
      {actions ? <div className="section-actions">{actions}</div> : null}
    </div>
  );
}

function GpuCapacity({ gpu }: { gpu?: GpuRow }) {
  const memoryUsed = typeof gpu?.memory_used_percent === "number" ? gpu.memory_used_percent : null;
  const kvUsed = typeof gpu?.kv_utilization_pct === "number" ? gpu.kv_utilization_pct : null;
  const jobPercent =
    numberOrZero(gpu?.max_jobs) > 0 ? (numberOrZero(gpu?.active_jobs) / numberOrZero(gpu?.max_jobs)) * 100 : 0;

  return (
    <section className="status-panel">
      <div className="panel-heading">
        <Cpu size={18} aria-hidden="true" />
        <div>
          <h2>RTX Worker</h2>
          <span>{gpu?.gpu_id ?? "waiting for GPU"}</span>
        </div>
        <StatusPill tone={statusTone(gpu?.status)} label={gpu?.status ?? "unknown"} />
      </div>
      <div className="gpu-model">{gpu?.model ?? "-"}</div>
      <div className="gauge-list">
        <GaugeRow label="Memory" value={fmtPercent(memoryUsed)} detail={`${fmtGbFromMb(gpu?.memory_used_mb)} / ${fmtGbFromMb(gpu?.memory_total_mb)}`} percent={memoryUsed} />
        <GaugeRow label="KV cache" value={fmtPercent(kvUsed)} detail={`${fmtCompact(gpu?.kv_free_tokens)} free tokens`} percent={kvUsed} />
        <GaugeRow label="Jobs" value={`${fmtInt(gpu?.active_jobs)}/${fmtInt(gpu?.max_jobs)}`} detail={`${fmtInt(gpu?.router_inflight)} router inflight`} percent={jobPercent} />
      </div>
      <div className="panel-footer">
        <span>Util {fmtPercent(gpu?.utilization_gpu_percent)}</span>
        <span>Temp {fmtCelsius(gpu?.temperature_gpu_c)}</span>
        <span>{gpu?.metrics_source ?? "metrics"}</span>
      </div>
    </section>
  );
}

function GaugeRow({
  label,
  value,
  detail,
  percent,
}: {
  label: string;
  value: string;
  detail: string;
  percent: number | null;
}) {
  return (
    <div className="gauge-row">
      <div>
        <strong>{label}</strong>
        <span>{detail}</span>
      </div>
      <div className="gauge-value">{value}</div>
      <ProgressBar value={percent} tone="info" />
    </div>
  );
}

function NetworkSummary({ verathos, epoch }: { verathos?: DashboardPayload["verathos"]; epoch?: DashboardPayload["epoch"] }) {
  const network = verathos?.network;
  return (
    <section className="status-panel">
      <div className="panel-heading">
        <Network size={18} aria-hidden="true" />
        <div>
          <h2>Network</h2>
          <span>Verathos epoch {fmtInt(verathos?.epoch_number)}</span>
        </div>
        <StatusPill tone={boolTone(verathos?.proxy_connected)} label={verathos?.proxy_connected ? "connected" : "unknown"} />
      </div>
      <div className="kv-grid">
        <Kpi label="Healthy miners" value={`${fmtInt(network?.healthy_miners)}/${fmtInt(network?.total_miners)}`} />
        <Kpi label="Validators" value={fmtInt(network?.total_validators)} />
        <Kpi label="Organic req" value={fmtCompact(network?.organic_requests)} />
        <Kpi label="Organic tok" value={fmtCompact(network?.organic_tokens)} />
      </div>
      <div className="panel-footer">
        <span>Block {fmtInt(epoch?.current_block)}</span>
        <span>{fmtInt(epoch?.remaining_blocks)} blocks left</span>
        <span>Next {fmtTime(epoch?.estimated_next_epoch_at)}</span>
      </div>
    </section>
  );
}

function RuntimeSummary({ data }: { data: DashboardPayload | null }) {
  const supervisor = data?.supervisor;
  const lease = data?.lease_watcher;
  const receipt = data?.receipt_integrity;
  return (
    <section className="status-panel">
      <div className="panel-heading">
        <HardDrive size={18} aria-hidden="true" />
        <div>
          <h2>Runtime</h2>
          <span>{fmtDateTime(data?.checked_at)}</span>
        </div>
        <StatusPill tone={statusTone(supervisor?.status)} label={supervisor?.status ?? "unknown"} />
      </div>
      <div className="kv-grid">
        <Kpi label="Processes" value={`${fmtInt(supervisor?.summary?.running)}/${fmtInt(supervisor?.summary?.total)}`} />
        <Kpi label="Leases" value={lease?.status ?? "unknown"} tone={statusTone(lease?.status)} />
        <Kpi label="Receipts" value={receipt?.status ?? "unknown"} tone={statusTone(receipt?.status)} />
        <Kpi label="Reloads" value={fmtInt((data?.topology?.reload_count as number | undefined) ?? 0)} />
      </div>
      <div className="panel-footer">
        <span>Router logs private</span>
        <span>Management API private</span>
      </div>
    </section>
  );
}

function Kpi({ label, value, tone = "muted" }: { label: string; value: string; tone?: StatusTone }) {
  return (
    <div className={`kpi tone-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function MinersTable({ miners }: { miners: MinerRow[] }) {
  return (
    <section className="section-block">
      <SectionHeader icon={Activity} title="Miners" detail={`${miners.length} registered hotkeys`} />
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Miner</th>
              <th>Chain</th>
              <th>Slots</th>
              <th>Score</th>
              <th>Requests</th>
              <th>Success</th>
              <th>Ports</th>
            </tr>
          </thead>
          <tbody>
            {miners.map((miner) => {
              const rate = successRate(miner.success_count, miner.failure_count);
              return (
                <tr key={miner.miner_id}>
                  <td>
                    <div className="cell-main">{miner.miner_id}</div>
                    <div className="cell-sub mono">{shortId(miner.hotkey_ss58, 12)}</div>
                  </td>
                  <td>
                    <StatusPill tone={statusTone(miner.chain_status)} label={miner.chain_status ?? "unknown"} />
                    <div className="cell-sub">uid {miner.chain_uid ?? "-"}</div>
                  </td>
                  <td>
                    <div className="cell-main">
                      {fmtInt(miner.healthy_slots)}/{fmtInt(miner.total_slots)}
                    </div>
                    <div className="cell-sub">{fmtInt(miner.supervised_slots)} supervised</div>
                  </td>
                  <td>
                    <div className="score-pill">{fmtScore(miner.score)}</div>
                    <div className="cell-sub">{miner.score_source ?? "-"}</div>
                  </td>
                  <td>
                    <div className="cell-main">{fmtInt(miner.request_count)}</div>
                    <div className="cell-sub">{miner.count_source ?? "live"}</div>
                  </td>
                  <td>
                    <div className="cell-main">{rate === null ? "-" : fmtPercent(rate)}</div>
                    <div className="cell-sub">
                      {fmtInt(miner.success_count)} / {fmtInt(miner.failure_count)}
                    </div>
                  </td>
                  <td className="mono wrap-cell">{asArray(miner.ports).join(", ")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SlotHealthGrid({ slots }: { slots: SlotRow[] }) {
  return (
    <section className="section-block">
      <SectionHeader icon={Layers3} title="Slot Map" detail={`${slots.filter((slot) => slot.healthy).length}/${slots.length} healthy`} />
      <div className="slot-map">
        {slots.map((slot) => (
          <div key={slot.slot_id ?? `${slot.miner_id}-${slot.port}`} className={`slot-chip tone-${slot.healthy ? "good" : "bad"}`}>
            <span>{slot.miner_id}</span>
            <strong>{slot.slot_index}</strong>
            <small>{slot.port}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

function SlotsTable({ slots }: { slots: SlotRow[] }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Slot</th>
            <th>Port</th>
            <th>Process</th>
            <th>Requests</th>
            <th>Success</th>
            <th>Verathos</th>
            <th>Last Seen</th>
            <th>Error</th>
          </tr>
        </thead>
        <tbody>
          {slots.map((slot) => {
            const rate = successRate(slot.success_count, slot.failure_count);
            return (
              <tr key={slot.slot_id ?? `${slot.miner_id}-${slot.port}`}>
                <td>
                  <div className="cell-main">
                    {slot.miner_id} / {slot.slot_index}
                  </div>
                  <div className="cell-sub mono">{shortId(slot.slot_id, 10)}</div>
                </td>
                <td className="mono">{slot.port}</td>
                <td>
                  <StatusPill tone={statusTone(slotStatus(slot))} label={slotStatus(slot)} />
                  <div className="cell-sub">pid {slot.process_pid ?? "-"}</div>
                </td>
                <td>
                  <div className="cell-main">{fmtInt(slot.request_count)}</div>
                  <div className="cell-sub">{slot.count_source ?? "live"}</div>
                </td>
                <td>
                  <div className="cell-main">{rate === null ? "-" : fmtPercent(rate)}</div>
                  <div className="cell-sub">
                    {fmtInt(slot.success_count)} / {fmtInt(slot.failure_count)}
                  </div>
                </td>
                <td>
                  <div className="cell-main">{fmtScore(slot.verathos_score)}</div>
                  <div className="cell-sub">{slot.verathos_rows ?? 0} rows</div>
                </td>
                <td>{fmtDateTime(slot.last_seen ?? undefined)}</td>
                <td className="wrap-cell">{slot.last_error ?? slot.process_last_error ?? "-"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function LeaseSummary({ lease }: { lease?: DashboardPayload["lease_watcher"] }) {
  const watchers = asArray(lease?.watchers);
  return (
    <div className="summary-grid">
      <Kpi label="Watcher status" value={lease?.status ?? "unknown"} tone={statusTone(lease?.status)} />
      <Kpi label="Matched slots" value={`${fmtInt(lease?.matched_slots)}/${fmtInt(lease?.slot_count)}`} />
      <Kpi label="Due now" value={fmtInt(lease?.due_count)} tone={numberOrZero(lease?.due_count) > 0 ? "warn" : "good"} />
      <Kpi label="Watchers" value={fmtInt(watchers.length)} />
      <Kpi label="Next check" value={fmtTime(lease?.next_check_at_iso)} />
      <Kpi label="Next renew" value={fmtTime(lease?.next_renew_at_iso)} />
    </div>
  );
}

function LeaseTable({ slots }: { slots: LeaseDisplaySlot[] }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Lease</th>
            <th>Endpoint</th>
            <th>Model</th>
            <th>Remaining</th>
            <th>Next Renew</th>
            <th>Expires</th>
          </tr>
        </thead>
        <tbody>
          {slots.map((slot) => (
            <tr key={`${slot.hotkey ?? "lease"}-${slot.slot_id ?? slot.slot_index}`}>
              <td>
                <div className="cell-main">
                  {slot.hotkey ?? "-"} / {slot.slot_index ?? "-"}
                </div>
                <StatusPill tone={slot.due ? "warn" : boolTone(slot.active)} label={slot.due ? "due" : slot.active ? "active" : "inactive"} />
              </td>
              <td className="mono wrap-cell">{slot.endpoint ?? "-"}</td>
              <td>
                <div className="cell-main">{slot.model_index ?? "-"}</div>
                <div className="cell-sub">{slot.quant ?? "-"} · {fmtCompact(slot.max_context_len)}</div>
              </td>
              <td>{fmtDuration(slot.remaining_seconds)}</td>
              <td>{fmtDateTime(slot.next_renew_at_iso)}</td>
              <td>{fmtDateTime(slot.expires_at_iso)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReceiptSummary({ receipt }: { receipt?: DashboardPayload["receipt_integrity"] }) {
  return (
    <div className="summary-grid">
      <Kpi label="Status" value={receipt?.status ?? "unknown"} tone={statusTone(receipt?.status)} />
      <Kpi label="OK slots" value={`${fmtInt(receipt?.ok_slots)}/${fmtInt(receipt?.slot_count)}`} />
      <Kpi label="Latest epoch" value={asArray(receipt?.latest_epochs).join(", ") || "-"} />
      <Kpi label="Proof passes" value={fmtInt(receipt?.latest_proof_passes)} tone="good" />
      <Kpi label="Proof fails" value={fmtInt(receipt?.latest_proof_failures)} tone={numberOrZero(receipt?.latest_proof_failures) > 0 ? "bad" : "good"} />
      <Kpi label="Wrong model" value={fmtInt(receipt?.wrong_model_index)} tone={numberOrZero(receipt?.wrong_model_index) > 0 ? "bad" : "good"} />
    </div>
  );
}

function ReceiptTable({ slots }: { slots: ReceiptSlot[] }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Slot</th>
            <th>Status</th>
            <th>Epoch</th>
            <th>Receipts</th>
            <th>Validators</th>
            <th>Proofs</th>
            <th>Last Receipt</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          {slots.map((slot) => (
            <tr key={slot.slot_id ?? `${slot.miner_id}-${slot.slot_index}`}>
              <td>
                <div className="cell-main">
                  {slot.miner_id} / {slot.slot_index}
                </div>
                <div className="cell-sub mono">{shortId(slot.slot_id, 10)}</div>
              </td>
              <td><StatusPill tone={statusTone(slot.status)} label={slot.status ?? "unknown"} /></td>
              <td>{slot.latest_epoch ?? "-"}</td>
              <td>
                <div className="cell-main">{fmtInt(slot.latest_epoch_receipts)} latest</div>
                <div className="cell-sub">{fmtInt(slot.total_receipts)} stored</div>
              </td>
              <td>{fmtInt(slot.latest_validator_count)}</td>
              <td>
                <div className="cell-main">{fmtInt(slot.latest_proof_passes)} / {fmtInt(slot.latest_proof_failures)}</div>
                <div className="cell-sub">{fmtInt(slot.latest_proof_requests)} requests</div>
              </td>
              <td>{fmtDateTime(slot.last_receipt_at_iso ?? undefined)}</td>
              <td className="wrap-cell">{slot.stale ? "stale" : slot.last_error ?? "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SupervisorSummary({ supervisor }: { supervisor?: DashboardPayload["supervisor"] }) {
  return (
    <div className="summary-grid">
      <Kpi label="Status" value={supervisor?.status ?? "unknown"} tone={statusTone(supervisor?.status)} />
      <Kpi label="PID" value={fmtInt(supervisor?.pid)} />
      <Kpi label="Running" value={fmtInt(supervisor?.summary?.running)} tone="good" />
      <Kpi label="Down" value={fmtInt(supervisor?.summary?.down)} tone={numberOrZero(supervisor?.summary?.down) > 0 ? "bad" : "good"} />
      <Kpi label="Restarting" value={fmtInt(supervisor?.summary?.restarting)} tone={numberOrZero(supervisor?.summary?.restarting) > 0 ? "warn" : "good"} />
      <Kpi label="Slots" value={fmtInt(supervisor?.summary?.slots)} />
    </div>
  );
}

function SupervisorTable({ processes }: { processes: SupervisorProcess[] }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Process</th>
            <th>Kind</th>
            <th>Status</th>
            <th>PID</th>
            <th>Slot</th>
            <th>Restarts</th>
            <th>Detail</th>
          </tr>
        </thead>
        <tbody>
          {processes.map((process) => (
            <tr key={process.name ?? `${process.kind}-${process.pid}`}>
              <td>
                <div className="cell-main">{process.name}</div>
                <div className="cell-sub">{process.miner_id ?? "-"}</div>
              </td>
              <td>{process.kind ?? "-"}</td>
              <td><StatusPill tone={statusTone(process.status)} label={process.status ?? "unknown"} /></td>
              <td className="mono">{process.pid ?? "-"}</td>
              <td>{process.slot_index ?? "-"}</td>
              <td>{fmtInt(process.restart_count)}</td>
              <td className="wrap-cell">{process.last_error ?? (process.managed_by_supervisor ? "supervised" : "external")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function collectLeaseSlots(data: DashboardPayload | null): LeaseDisplaySlot[] {
  const lease = data?.lease_watcher;
  const direct = asArray(lease?.slots).map((slot) => ({ ...slot, hotkey: lease?.hotkey }));
  if (direct.length > 0) return direct;

  return asArray(lease?.watchers).flatMap((watcher) =>
    asArray(watcher.slots).map((slot) => ({
      ...slot,
      hotkey: watcher.hotkey,
    })),
  );
}

function epochProgress(epoch: DashboardPayload["epoch"]): number | null {
  const total = numberOrZero(epoch?.epoch_blocks);
  const done = numberOrZero(epoch?.blocks_into_epoch);
  if (total <= 0) return null;
  return (done / total) * 100;
}
