"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, X } from "lucide-react";
import { toast } from "sonner";

import { StatusBadge } from "@/components/dashboard/status-badge";
import { useDashboard } from "@/components/dashboard/dashboard-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useUser } from "@/components/user-provider";
import { API, form } from "@/lib/api";

type ScheduleStatus = "PENDING" | "ACTIVE" | "DONE" | "CANCELED";
type MaintenanceSchedule = {
  id: number;
  startAt: string;
  endAt: string;
  message: string;
  status: ScheduleStatus;
  createdAt: string;
  startedAt: string | null;
  endedAt: string | null;
};

const PROJECT_ID_KEY = "switchboard.projectId";
const DEFAULT_MESSAGE = "We're making a few improvements. Please try again shortly.";
const statusTone = { PENDING: "blue", ACTIVE: "warning", DONE: "success", CANCELED: "neutral" } as const;

function scheduleUrl(flagKey: string, env: string, projectId: string) {
  return `${API}/flags/${encodeURIComponent(flagKey)}/maintenance-schedules?env=${encodeURIComponent(env)}&projectId=${encodeURIComponent(projectId)}`;
}

function scheduleCancelUrl(flagKey: string, scheduleId: number, env: string, projectId: string) {
  return `${API}/flags/${encodeURIComponent(flagKey)}/maintenance-schedules/${scheduleId}/cancel?env=${encodeURIComponent(env)}&projectId=${encodeURIComponent(projectId)}`;
}

function toUtcInstant(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Enter a valid start and end time");
  }
  return date.toISOString();
}

export function MaintenanceSchedulePanel({ flagKey }: { flagKey: string }) {
  const { env } = useDashboard();
  const { user, authenticatedFetch } = useUser();
  const canManage = user !== null;
  const [schedules, setSchedules] = useState<MaintenanceSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [message, setMessage] = useState(DEFAULT_MESSAGE);

  const loadSchedules = useCallback(async (signal?: AbortSignal) => {
    if (!canManage) {
      setLoading(false);
      return;
    }

    const projectId = localStorage.getItem(PROJECT_ID_KEY);
    if (!projectId) {
      setLoadError("Select a project before managing maintenance schedules.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError("");
    try {
      const response = await authenticatedFetch(scheduleUrl(flagKey, env, projectId), {
        cache: "no-store",
        signal,
      });
      if (!response.ok) {
        throw new Error((await response.text()) || "Could not load maintenance schedules");
      }
      const data = (await response.json()) as MaintenanceSchedule[];
      if (!signal?.aborted) setSchedules(data);
    } catch (error) {
      if (!signal?.aborted) {
        setLoadError(error instanceof Error ? error.message : "Could not load maintenance schedules");
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [authenticatedFetch, env, flagKey, canManage]);

  useEffect(() => {
    const controller = new AbortController();
    void loadSchedules(controller.signal);
    return () => controller.abort();
  }, [loadSchedules]);

  async function createSchedule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const projectId = localStorage.getItem(PROJECT_ID_KEY);
    if (!projectId || busy) return;
    setBusy(true);
    try {
      const response = await authenticatedFetch(scheduleUrl(flagKey, env, projectId), {
        method: "POST",
        body: form({
          env,
          startAt: toUtcInstant(startAt),
          endAt: toUtcInstant(endAt),
          message: message.trim(),
        }),
      });
      if (!response.ok) {
        throw new Error((await response.text()) || "Could not schedule maintenance");
      }
      setStartAt("");
      setEndAt("");
      toast.success("Maintenance window scheduled");
      await loadSchedules();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not schedule maintenance");
    } finally {
      setBusy(false);
    }
  }

  async function cancelSchedule(schedule: MaintenanceSchedule) {
    const projectId = localStorage.getItem(PROJECT_ID_KEY);
    if (!projectId || busy) return;
    setBusy(true);
    try {
      const response = await authenticatedFetch(
        scheduleCancelUrl(flagKey, schedule.id, env, projectId),
        { method: "POST", body: form({ env }) }
      );
      if (!response.ok) {
        throw new Error((await response.text()) || "Could not cancel maintenance schedule");
      }
      toast.success("Maintenance schedule canceled");
      await loadSchedules();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not cancel maintenance schedule");
    } finally {
      setBusy(false);
    }
  }

  if (!canManage) return null;

  return (
    <section className="rounded-2xl border bg-background p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <CalendarClock className="size-5" strokeWidth={1.5} />
        </span>
        <div>
          <h2 className="text-lg font-semibold">Scheduled maintenance</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            At the start, this environment switches to maintenance. At the end, its previous state is restored unless it was changed manually.
            Times are entered in your local timezone and stored in UTC.
          </p>
        </div>
      </div>

      <form onSubmit={createSchedule} className="mt-5 space-y-4 border-t pt-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="maintenance-start">Starts</Label>
            <Input id="maintenance-start" type="datetime-local" value={startAt} onChange={(event) => setStartAt(event.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="maintenance-end">Ends</Label>
            <Input id="maintenance-end" type="datetime-local" value={endAt} onChange={(event) => setEndAt(event.target.value)} required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="maintenance-schedule-message">Message for clients</Label>
          <Textarea
            id="maintenance-schedule-message"
            value={message}
            maxLength={1000}
            onChange={(event) => setMessage(event.target.value)}
            required
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={busy || !startAt || !endAt || !message.trim()}>
            Schedule maintenance
          </Button>
        </div>
      </form>

      <div className="mt-6 border-t pt-5">
        <h3 className="text-sm font-semibold">Maintenance windows for {env.toUpperCase()}</h3>
        {loading ? (
          <p className="mt-3 text-sm text-muted-foreground">Loading schedules…</p>
        ) : loadError ? (
          <p role="alert" className="mt-3 text-sm text-destructive">{loadError}</p>
        ) : schedules.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No scheduled maintenance for this environment.</p>
        ) : (
          <ul className="mt-3 divide-y">
            {schedules.map((schedule) => (
              <li key={schedule.id} className="flex flex-wrap items-start gap-3 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone={statusTone[schedule.status]}>{schedule.status}</StatusBadge>
                    <span className="text-sm font-medium">
                      {new Date(schedule.startAt).toLocaleString()} – {new Date(schedule.endAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="mb-0 mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{schedule.message}</p>
                </div>
                {(schedule.status === "PENDING" || schedule.status === "ACTIVE") && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => cancelSchedule(schedule)}
                  >
                    <X className="size-4" /> Cancel
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
