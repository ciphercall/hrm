import useInternetClock from "@/hooks/useInternetClock";

function getDhakaDate(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
    weekday: "short",
    month: "short",
    day: "2-digit",
  }).formatToParts(date);

  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

const SOURCE_LABELS = {
  internet: "Internet",
  terminal: "Terminal",
  server_fallback: "Server fallback",
};

const DOT_CLASSES = {
  internet: "bg-emerald-500",
  stale: "bg-amber-500",
  device: "bg-rose-500",
  pending: "bg-slate-400",
};

const STATE_LABELS = {
  internet: "Internet time",
  stale: "Internet time",
  device: "Device time",
  pending: "Checking time",
};

function statusTitle(state, { source, sampleCount, accuracyMs }) {
  if (state === "pending") return "Checking internet time…";
  if (state === "device") return "Device time — internet time is unavailable";
  const label = SOURCE_LABELS[source] || source || "NTP";
  const samples = sampleCount ? ` · ${sampleCount} samples` : "";
  const accuracy =
    accuracyMs === null ? "" : ` · ±${(accuracyMs / 1000).toFixed(1)}s`;
  if (state === "stale") {
    return `Internet time (unverified, re-sync pending) · ${label}${samples}${accuracy}`;
  }
  return `Internet time · ${label}${samples}${accuracy}`;
}

export default function LiveDateTime() {
  const clock = useInternetClock();
  const { now, synced, healthy, error } = clock;
  // Red only once a sync has actually failed; before that the dot is neutral.
  const state = synced
    ? healthy
      ? "internet"
      : "stale"
    : error
      ? "device"
      : "pending";
  const parts = getDhakaDate(now);

  const time = `${parts.hour}:${parts.minute}:${parts.second} ${parts.dayPeriod}`;
  const date = `${parts.weekday}, ${parts.month}-${parts.day}`;
  const clockLabel = STATE_LABELS[state];

  return (
    <div
      aria-label={`${time}, ${date}, ${clockLabel}`}
      className="flex flex-col items-start gap-0 whitespace-nowrap leading-tight text-slate-700 dark:text-slate-200 sm:flex-row sm:items-center sm:gap-2"
      title={statusTitle(state, clock)}
    >
      <time className="flex items-baseline gap-1 font-mono text-[10px] font-bold tabular-nums tracking-tight min-[400px]:text-xs sm:text-base">
        <span
          aria-hidden="true"
          className={`inline-block h-1.5 w-1.5 shrink-0 self-center rounded-full ${DOT_CLASSES[state]}`}
        />
        <span>{parts.hour}:{parts.minute}:{parts.second}</span>
        <span className="text-[8px] font-semibold leading-none sm:text-[10px]">
          {parts.dayPeriod}
        </span>
      </time>
      <span
        aria-hidden="true"
        className="hidden h-4 w-px bg-slate-300 dark:bg-slate-600 sm:block"
      />
      <time className="hidden text-[9px] font-medium text-slate-500 dark:text-slate-300 min-[400px]:block sm:text-xs">
        {date}
      </time>
    </div>
  );
}
