/**
 * Kiosk mode (#10): a chrome-light, touch-first view of the user's web
 * dashboard for wall-mounted displays.
 *
 * - Fits the lg layout into the viewport (no sideways scrolling).
 * - Sleeps on a per-display schedule (`?sleep=23:00&wake=06:00`, `sleep=off`):
 *   a near-black clock replaces the grid, which unmounts the widgets and so
 *   stops their polling. A tap wakes it for WAKE_OVERRIDE_MS.
 * - Holds a best-effort screen wake lock while awake.
 * - Keeps the last dashboard on screen while the server is unreachable and
 *   refreshes everything once `/readyz` answers again.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Moon, WifiOff, X } from 'lucide-react';
import { DashboardGrid } from '../components/DashboardGrid.js';
import { DashboardSkeleton } from '../components/DashboardSkeleton.js';
import { EmptyDashboard } from '../components/EmptyDashboard.js';
import { Button } from '../components/ui/button.js';
import { PublicViewProvider } from '../state/publicView.js';
import { queryClient } from '../state/queryClient.js';
import { useClockFormat } from '../state/bootstrap.js';
import { useActiveDashboard } from '../state/useActiveDashboard.js';
import { useConnectionMonitor } from '../hooks/useConnectionMonitor.js';
import { useWakeLock } from '../hooks/useWakeLock.js';
import { isAsleepAt, parseKioskSchedule } from '../lib/kioskSchedule.js';

export const WAKE_OVERRIDE_MS = 5 * 60_000;
const TICK_MS = 15_000;

function SleepSurface({ now, onWake }: { now: Date; onWake: () => void }) {
  const { hour12 } = useClockFormat();
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const time = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12 });
  return (
    <button
      ref={ref}
      type="button"
      onClick={onWake}
      aria-label={`Display asleep, ${time}. Wake display`}
      className="fixed inset-0 z-50 flex cursor-default flex-col items-center justify-center gap-2 bg-media text-media-fg-muted focus-visible:outline-none"
      data-kiosk-sleep
    >
      <span className="text-7xl font-extralight tabular-nums opacity-60">{time}</span>
      <span className="text-sm opacity-60">Tap to wake</span>
    </button>
  );
}

export function KioskPage() {
  const [params] = useSearchParams();
  const schedule = useMemo(() => parseKioskSchedule(params), [params]);
  const { isReady, isAuthenticated, user, activeDashboard, isDashboardLoading } = useActiveDashboard({
    device: 'web',
  });

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), TICK_MS);
    return () => clearInterval(id);
  }, []);

  const [manualSleep, setManualSleep] = useState(false);
  const [wakeUntil, setWakeUntil] = useState(0);
  const asleep = manualSleep || (isAsleepAt(now, schedule) && now.getTime() >= wakeUntil);

  const wake = useCallback(() => {
    const current = new Date();
    setManualSleep(false);
    setWakeUntil(current.getTime() + WAKE_OVERRIDE_MS);
    setNow(current);
  }, []);

  // Anything may have changed overnight, including the dashboard itself.
  const wasAsleep = useRef(asleep);
  useEffect(() => {
    if (wasAsleep.current && !asleep) void queryClient.invalidateQueries();
    wasAsleep.current = asleep;
  }, [asleep]);

  useWakeLock(!asleep);
  const { online } = useConnectionMonitor({
    enabled: !asleep,
    onReconnect: () => void queryClient.invalidateQueries(),
  });

  if (asleep) return <SleepSurface now={now} onWake={wake} />;

  const showGrid = activeDashboard && activeDashboard.placeholders.length > 0;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground" data-kiosk>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3">
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold">
          {activeDashboard?.name ?? 'HomeDash'}
        </h1>
        <div role="status">
          {!online && (
            <span className="inline-flex items-center gap-2 rounded-full border border-warning/20 bg-warning/10 px-3 py-1 text-sm text-warning-fg">
              <WifiOff aria-hidden="true" className="h-4 w-4" />
              Reconnecting, showing last update
            </span>
          )}
        </div>
        <Button variant="ghost" className="min-h-11 min-w-11 gap-2" onClick={() => setManualSleep(true)}>
          <Moon aria-hidden="true" className="h-5 w-5" />
          Sleep
        </Button>
        <Button asChild variant="ghost" className="min-h-11 min-w-11 gap-2">
          <Link to="/">
            <X aria-hidden="true" className="h-5 w-5" />
            Exit kiosk
          </Link>
        </Button>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        {!isReady || isDashboardLoading ? (
          <DashboardSkeleton />
        ) : showGrid ? (
          <PublicViewProvider isPublic={!isAuthenticated}>
            <DashboardGrid dashboard={activeDashboard} kiosk />
          </PublicViewProvider>
        ) : (
          <EmptyDashboard
            isAdmin={user?.role === 'admin'}
            isAuthenticated={isAuthenticated}
            hasNoDashboard={!activeDashboard}
          />
        )}
      </main>
    </div>
  );
}
