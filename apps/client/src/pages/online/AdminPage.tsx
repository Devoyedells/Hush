import { useCallback, useEffect, useState } from "react";
import { Activity, ArrowLeft, Check, Database, RefreshCw, Server, X } from "lucide-react";
import { Link, Navigate } from "react-router";
import { apiFetch, getSession, refreshSession, type Session } from "../../lib/api";

type KeepAliveState = {
  enabled: boolean;
  intervalMinutes: number;
  lastPingAt: string | null;
  lastPingOk: boolean;
  lastPingError: string | null;
  pingCount: number;
  pingUrl: string;
};

type HealthStatus = {
  status: "ok" | "error";
  service: string;
  uptime: number;
  checks: { postgres: string };
  checkedAt: string;
};

export function AdminPage() {
  const [session, setSession] = useState<Session | null>(getSession);
  const [sessionChecked, setSessionChecked] = useState(() => Boolean(getSession()));
  const [keepAlive, setKeepAlive] = useState<KeepAliveState | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const [healthResponse, keepAliveResponse] = await Promise.all([
        apiFetch("health/data"),
        apiFetch("health/keep-alive"),
      ]);
      const [healthBody, keepAliveBody] = await Promise.all([
        healthResponse.json(),
        keepAliveResponse.json(),
      ]);
      if (!healthResponse.ok)
        throw new Error(healthBody.message || "Could not load service health.");
      if (!keepAliveResponse.ok)
        throw new Error(keepAliveBody.message || "Could not load keep-alive settings.");
      setHealth(healthBody as HealthStatus);
      setKeepAlive(keepAliveBody as KeepAliveState);
      setError("");
      setLastUpdated(new Date());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load health status.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (getSession()) return;
    void refreshSession().then((restored) => {
      setSession(restored);
      setSessionChecked(true);
    });
  }, []);

  useEffect(() => {
    if (session?.user.role === "superadmin") void load();
  }, [session, load]);

  useEffect(() => {
    if (session?.user.role !== "superadmin") return;
    const timer = window.setInterval(() => void load(), 15_000);
    return () => window.clearInterval(timer);
  }, [session?.user.role, load]);

  async function toggleKeepAlive() {
    if (!keepAlive) return;
    setBusy(true);
    setError("");
    try {
      const response = await apiFetch("health/keep-alive/toggle", { method: "POST" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Could not update keep-alive.");
      setKeepAlive(body as KeepAliveState);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update keep-alive.");
    } finally {
      setBusy(false);
    }
  }

  async function pingNow() {
    setBusy(true);
    setError("");
    try {
      const response = await apiFetch("health/ping", { method: "POST" });
      const body = await response.json() as { ok?: boolean; error?: string | null; message?: string };
      if (!response.ok) throw new Error(body.message || "Could not ping the service.");
      if (!body.ok) setError(`Ping failed: ${body.error || "The endpoint did not respond successfully."}`);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not ping the service.");
    } finally {
      setBusy(false);
    }
  }

  if (!sessionChecked)
    return (
      <section className="flex flex-1 items-center justify-center py-12">
        <span className="loading loading-spinner text-primary" aria-label="Restoring sign-in" />
      </section>
    );
  if (session?.user.role !== "superadmin") return <Navigate to="/online" replace />;

  const databaseUp = health?.checks.postgres === "connected";
  const apiUp = health?.status === "ok";

  return (
    <section className="animate-page-enter flex-1 py-6">
      <Link className="btn btn-ghost btn-sm mb-6 px-0 text-base-content/70" to="/online">
        <ArrowLeft size={16} /> Back
      </Link>
      <div className="flex items-center gap-2 text-[10px] font-extrabold tracking-[.16em] text-primary">
        <Activity size={15} /> SUPERADMIN / PLATFORM HEALTH
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-4xl font-extrabold">Service health</h1>
          <p className="mt-2 text-sm text-base-content/70">
            Monitor the API and database, and manage the server keep-alive ping.
          </p>
        </div>
        <button
          className="btn btn-ghost btn-square btn-sm shrink-0"
          disabled={refreshing || busy}
          onClick={() => void load()}
          aria-label="Refresh service health"
          title="Refresh service health"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
        </button>
      </div>

      {error && <div role="alert" className="alert alert-error mt-4 text-xs">{error}</div>}

      <div className={`alert mt-5 border ${apiUp ? "border-success/30 bg-success/5" : "border-warning/30 bg-warning/5"}`}>
        {apiUp ? <Check size={18} className="text-success" /> : <X size={18} className="text-warning" />}
        <div>
          <strong>{apiUp ? "All systems operational" : health ? "Service needs attention" : "Checking services"}</strong>
          <p className="text-xs text-base-content/65">
            {health ? `${health.service} · ${Math.floor(health.uptime / 60)} minutes uptime` : "Waiting for health data."}
          </p>
        </div>
        <span className="ml-auto hidden text-[10px] text-base-content/50 sm:block">
          {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : ""}
        </span>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="card border border-base-content/10 bg-base-200">
          <div className="card-body flex-row items-center gap-3 p-4">
            <Server size={20} className={apiUp ? "text-success" : "text-error"} />
            <div className="flex-1">
              <span className="text-[9px] font-extrabold tracking-widest text-base-content/55">API PROCESS</span>
              <strong className="block">{apiUp ? "Operational" : health ? "Degraded" : "Unavailable"}</strong>
            </div>
          </div>
        </div>
        <div className="card border border-base-content/10 bg-base-200">
          <div className="card-body flex-row items-center gap-3 p-4">
            <Database size={20} className={databaseUp ? "text-success" : "text-error"} />
            <div className="flex-1">
              <span className="text-[9px] font-extrabold tracking-widest text-base-content/55">POSTGRESQL</span>
              <strong className="block">{health?.checks.postgres || "Checking"}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="card mt-3 border border-primary/25 bg-base-200">
        <div className="card-body gap-3 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold">Automatic keep-alive</h2>
                <span className={`badge badge-sm ${keepAlive?.enabled ? "badge-success" : "badge-ghost"}`}>
                  {keepAlive ? keepAlive.enabled ? "Active" : "Paused" : "Loading"}
                </span>
              </div>
              <p className="mt-1 text-xs text-base-content/65">
                {keepAlive
                  ? `Pings the service every ${keepAlive.intervalMinutes} minutes · ${keepAlive.pingCount} total checks`
                  : "Fetching the current keep-alive settings."}
              </p>
              {keepAlive?.lastPingAt && (
                <p className="mt-1 text-[10px] text-base-content/55">
                  Last ping {new Date(keepAlive.lastPingAt).toLocaleString()} · {keepAlive.lastPingOk ? "successful" : keepAlive.lastPingError || "failed"}
                </p>
              )}
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <button className="btn btn-outline btn-sm" disabled={busy || !keepAlive} onClick={() => void pingNow()}>
                Ping now
              </button>
              <button className="btn btn-primary btn-sm" disabled={busy || !keepAlive} onClick={() => void toggleKeepAlive()}>
                {keepAlive?.enabled ? "Pause keep-alive" : "Enable keep-alive"}
              </button>
            </div>
          </div>
          {keepAlive?.pingUrl && (
            <p className="break-all border-t border-base-content/10 pt-2 text-[10px] text-base-content/50">
              Health endpoint: {keepAlive.pingUrl}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
