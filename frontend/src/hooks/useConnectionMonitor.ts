/**
 * Kiosk connection monitor (#10): probes `/readyz` and reports whether the
 * HomeDash server is reachable. Calls `onReconnect` once when a lost
 * connection comes back so the page can refresh its data.
 */

import { useEffect, useRef, useState } from 'react';

export const ONLINE_PROBE_MS = 30_000;
export const OFFLINE_PROBE_MS = 5_000;
const PROBE_TIMEOUT_MS = 5_000;

async function probe(): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    const res = await fetch('/readyz', { cache: 'no-store', signal: controller.signal });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export function useConnectionMonitor({
  enabled,
  onReconnect,
}: {
  enabled: boolean;
  onReconnect: () => void;
}): { online: boolean } {
  const [online, setOnline] = useState(true);
  const onlineRef = useRef(true);
  const onReconnectRef = useRef(onReconnect);
  useEffect(() => {
    onReconnectRef.current = onReconnect;
  });

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const check = async () => {
      clearTimeout(timer);
      const ok = await probe();
      if (cancelled) return;
      if (ok !== onlineRef.current) {
        onlineRef.current = ok;
        setOnline(ok);
        if (ok) onReconnectRef.current();
      }
      timer = setTimeout(() => void check(), ok ? ONLINE_PROBE_MS : OFFLINE_PROBE_MS);
    };

    const recheck = () => void check();
    void check();
    window.addEventListener('online', recheck);
    window.addEventListener('offline', recheck);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      window.removeEventListener('online', recheck);
      window.removeEventListener('offline', recheck);
    };
  }, [enabled]);

  return { online };
}
