import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source =
  readFileSync(
    new URL("../src/services/SystemTimeService.js", import.meta.url),
    "utf8"
  )
    .replace(/import ServiceBase[^;]+;/, "")
    .replace("export default class", "class") + "; SystemTimeService";

// axios stub per test: the service must never throw, only return null.
function makeService(respond) {
  const requests = [];
  class Base {
    constructor() {
      this.baseURL = "https://erp.example";
      this.axios = {
        get: async (url, config) => {
          requests.push({ url, config });
          return respond(url, config);
        },
      };
    }
  }
  const Service = runInNewContext(source, { ServiceBase: Base });
  return { service: new Service(), requests };
}

test("time snapshot is normalised from the public /api/v1/time payload", async () => {
  const signal = new AbortController().signal;
  const { service, requests } = makeService(async () => ({
    data: {
      success: true,
      internet_time: "2026-10-08T09:15:22+00:00",
      source: "internet",
      sample_count: 4,
      spread_ms: 180,
      healthy: true,
      timezone: "Asia/Dhaka",
    },
  }));

  // Spread keeps the assertion in this realm (the service class runs in a vm).
  assert.deepEqual(
    { ...(await service.fetchTime({ signal })) },
    {
      internetTime: "2026-10-08T09:15:22.000Z",
      source: "internet",
      sampleCount: 4,
      spreadMs: 180,
      healthy: true,
      timezone: "Asia/Dhaka",
    }
  );
  assert.equal(requests[0].url, "https://erp.example/api/v1/time");
  assert.equal(requests[0].config.signal, signal);
});

test("camelCase payloads and missing optional fields are tolerated", async () => {
  const { service } = makeService(async () => ({
    data: {
      internetTime: "2026-10-08T09:15:22Z",
      source: "",
      sampleCount: "3",
      spreadMs: "42.5",
    },
  }));

  assert.deepEqual(
    { ...(await service.fetchTime()) },
    {
      internetTime: "2026-10-08T09:15:22.000Z",
      source: "unknown",
      sampleCount: 3,
      spreadMs: 42.5,
      healthy: true,
      timezone: "",
    }
  );
});

test("unhealthy snapshots keep the backend flag", async () => {
  const { service } = makeService(async () => ({
    data: {
      success: true,
      internet_time: "2026-10-08 09:15:22",
      source: "server_fallback",
      sample_count: 0,
      spread_ms: null,
      healthy: false,
      timezone: "Asia/Dhaka",
    },
  }));

  const snapshot = await service.fetchTime();
  assert.equal(snapshot.internetTime, "2026-10-08T09:15:22.000Z");
  assert.equal(snapshot.healthy, false);
  assert.equal(snapshot.spreadMs, null);
  assert.equal(snapshot.sampleCount, 0);
});

test("network failures resolve to null instead of throwing", async () => {
  const { service } = makeService(async () => {
    throw new Error("Network Error");
  });

  assert.equal(await service.fetchTime(), null);
});

test("malformed payloads resolve to null instead of throwing", async () => {
  const responses = [
    undefined,
    {},
    { data: undefined },
    { data: null },
    { data: { success: false, internet_time: "2026-10-08T09:15:22Z" } },
    { data: { success: true } },
    { data: { success: true, internet_time: "" } },
    { data: { success: true, internet_time: "not-a-time" } },
    { data: [{ internet_time: "2026-10-08T09:15:22Z" }] },
  ];

  for (const response of responses) {
    const { service } = makeService(async () => response);
    assert.equal(await service.fetchTime(), null);
  }
});
