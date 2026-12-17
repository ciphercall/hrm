import ServiceBase from "./ServiceBase";

const text = (input) => (input == null ? "" : String(input).trim());

// Backend ISO strings may arrive without an offset; they are UTC.
const isoTime = (input) => {
  const raw = text(input);
  if (!raw) return null;
  const zoned = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw)
    ? raw
    : `${raw.replace(" ", "T")}Z`;
  const ms = Date.parse(zoned);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
};

const numberOrNull = (input) => {
  if (input === null || input === undefined || input === "") return null;
  const value = Number(input);
  return Number.isFinite(value) ? value : null;
};

/** Internet-time snapshot from the public `/api/v1/time` probe. */
export default class SystemTimeService extends ServiceBase {
  // Never throws: callers fall back to the device clock on null.
  async fetchTime(config = {}) {
    try {
      const response = await this.axios.get(
        `${this.baseURL}/api/v1/time`,
        config
      );
      const payload = response?.data;
      if (!payload || payload.success === false) return null;
      const internetTime = isoTime(
        payload.internet_time ?? payload.internetTime
      );
      if (!internetTime) return null;
      return {
        internetTime,
        source: text(payload.source) || "unknown",
        sampleCount:
          numberOrNull(payload.sample_count ?? payload.sampleCount) ?? 0,
        spreadMs: numberOrNull(payload.spread_ms ?? payload.spreadMs),
        healthy: typeof payload.healthy === "boolean" ? payload.healthy : true,
        timezone: text(payload.timezone),
      };
    } catch {
      return null;
    }
  }
}
