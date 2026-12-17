import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Exercise the real service with an isolated HTTP adapter.
const source = (
  await readFile(
    new URL("../src/services/EmployeeTransferService.js", import.meta.url),
    "utf8"
  )
).replace(
  /import ServiceBase from ["']\.\/ServiceBase["'];/,
  "class ServiceBase {}"
);
const { default: Service } = await import(
  `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`
);

test("transfer pagination sends filters, page, limit and cancellation signal", async () => {
  const service = new Service(),
    signal = new AbortController().signal;
  service.baseURL = "https://example.test";
  service.axios = {
    get: async (url, config) => {
      assert.equal(url, "https://example.test/api/v1/emptransfers");
      assert.equal(config.signal, signal);
      assert.deepEqual(config.params, {
        employeeId: "8",
        sectorId: "2",
        status: "approved",
        startDate: "2026-10-01",
        endDate: "2026-10-07",
        page: 2,
        limit: 50,
      });
      return { data: { data: [{ id: 51 }], meta: { total: 61 } } };
    },
  };
  assert.deepEqual(
    await service.getPage(
      "8",
      "2",
      "approved",
      "2026-10-01",
      "2026-10-07",
      2,
      50,
      { signal }
    ),
    { rows: [{ id: 51 }], total: 61 }
  );
});

test("transfer pagination supports nested paginator and rejects unbounded results", async () => {
  const service = new Service();
  service.axios = {
    get: async () => ({ data: { data: { data: [{ id: 1 }], total: 100 } } }),
  };
  assert.equal((await service.getPage()).total, 100);
  service.axios.get = async () => ({
    data: { data: Array.from({ length: 51 }, (_, id) => ({ id })) },
  });
  await assert.rejects(service.getPage(), /did not apply pagination/);
});
