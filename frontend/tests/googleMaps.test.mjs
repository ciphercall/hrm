import test from "node:test";
import assert from "node:assert/strict";
import { humanReadableAddress } from "../src/pages/attendance/googleMaps.js";

test("strips a leading plus code from the formatted address", () => {
  assert.equal(
    humanReadableAddress([
      { formatted_address: "Q734+4J4, Jummapara Rd, Rangpur, Bangladesh" },
    ]),
    "Jummapara Rd, Rangpur, Bangladesh"
  );
});

test("prefers a street-led result over a plus-code-led one", () => {
  assert.equal(
    humanReadableAddress([
      { formatted_address: "Q734+4J4, Rangpur, Bangladesh" },
      { formatted_address: "Jummapara Rd, Rangpur 5400, Bangladesh" },
    ]),
    "Jummapara Rd, Rangpur 5400, Bangladesh"
  );
});

test("leaves normal street addresses untouched", () => {
  assert.equal(
    humanReadableAddress([
      { formatted_address: "Gulshan Ave, Dhaka 1212, Bangladesh" },
    ]),
    "Gulshan Ave, Dhaka 1212, Bangladesh"
  );
});

test("strips a full-length plus code and falls back to the locality", () => {
  assert.equal(
    humanReadableAddress([
      { formatted_address: "849VCWC8+R9, Rangpur, Bangladesh" },
    ]),
    "Rangpur, Bangladesh"
  );
});

test("returns null when nothing usable resolves", () => {
  assert.equal(humanReadableAddress([]), null);
  assert.equal(humanReadableAddress(undefined), null);
  assert.equal(humanReadableAddress([{ formatted_address: "" }]), null);
});
