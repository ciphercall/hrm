import { useEffect, useMemo, useState } from "react";
import SystemTimeService from "@/services/SystemTimeService";

const SYNC_INTERVAL_MS = 10 * 60 * 1000;
const STALE_AFTER_MS = 2 * SYNC_INTERVAL_MS;
const TICK_MS = 1000;
const UNHEALTHY_SPREAD_MS = 5000;
const SYNC_ERROR = "Internet time is unavailable.";

// performance.now() is monotonic, so ticks between syncs ignore wall-clock
// changes (manual device time edits, NTP jumps).
const monotonicNow = () =>
  typeof performance !== "undefined" && typeof performance.now === "function"
    ? performance.now()
    : Date.now();

const parseIso = (input) => {
  const ms = Date.parse(input);
  return Number.isFinite(ms) ? ms : null;
};

/**
 * Internet clock: one `/api/v1/time` fetch per 10 minutes (and on focus), every
 * tick derived locally from a monotonic anchor so nothing polls per second.
 */
export default function useInternetClock() {
  const [anchor, setAnchor] = useState(null);
  const [meta, setMeta] = useState({
    source: "",
    sampleCount: 0,
    spreadMs: null,
    healthy: false,
    lastSyncAt: 0,
    error: "",
  });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(
      () => setTick((value) => value + 1),
      TICK_MS
    );
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;

    const sync = async () => {
      const result = await new SystemTimeService().fetchTime();
      if (!active) return;
      const baseMs = result ? parseIso(result.internetTime) : null;
      if (baseMs === null) {
        // A previous anchor stays usable (labelled stale); without one the
        // browser clock takes over and `synced` stays false.
        setMeta((current) => ({
          ...current,
          healthy: false,
          error: SYNC_ERROR,
        }));
        return;
      }
      setAnchor({ baseMs, monotonic: monotonicNow() });
      setMeta({
        source: result.source,
        sampleCount: result.sampleCount,
        spreadMs: result.spreadMs,
        healthy: result.healthy,
        lastSyncAt: Date.now(),
        error: "",
      });
    };

    sync();
    const timer = window.setInterval(sync, SYNC_INTERVAL_MS);
    const onFocus = () => sync();
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const now = useMemo(() => {
    if (!anchor) return new Date();
    return new Date(anchor.baseMs + (monotonicNow() - anchor.monotonic));
    // `tick` is the intended dependency: it re-derives the time every second.
  }, [anchor, tick]);

  const synced = Boolean(anchor);
  const stale =
    Boolean(meta.lastSyncAt) && Date.now() - meta.lastSyncAt > STALE_AFTER_MS;
  const drifted = meta.spreadMs !== null && meta.spreadMs > UNHEALTHY_SPREAD_MS;
  const healthy = synced && meta.healthy && !stale && !drifted;

  return {
    now,
    synced,
    healthy,
    source: meta.source,
    sampleCount: meta.sampleCount,
    accuracyMs: meta.spreadMs === null ? null : Math.round(meta.spreadMs / 2),
    error: meta.error,
  };
}

export { useInternetClock };
