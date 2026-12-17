import test from "node:test";
import assert from "node:assert/strict";
import {
  fromGuest,
  guestPayload,
  validateGuest,
  hasMeal,
  sectorNames,
  person,
} from "../src/pages/guest/guestFields.js";
test("guest edit preserves multiple sectors, meal, creator approval, and dates", () => {
  const form = fromGuest({
    guestName: "Visitor",
    guestPhoneNumber: "001122",
    guestType: "Visited",
    guestMeal: "Yes",
    sectors: [
      { id: 2, name: "Farm" },
      { id: 4, name: "Office" },
    ],
    comeFrom: "Dhaka",
    comeDate: "2026-10-07T00:00:00",
    goDate: "2026-10-08",
    crBy: { id: 9, name: "Creator" },
    appBy: { id: 10, name: "Approver" },
    status: "approved",
  });
  const payload = guestPayload(form, true);
  assert.deepEqual(payload.getAll("sectorIds[]"), ["2", "4"]);
  assert.equal(payload.get("guestMeal"), "Yes");
  assert.equal(payload.get("guestPhoneNumber"), "001122");
  assert.equal(payload.get("crBy"), "9");
  assert.equal(payload.get("appBy"), "10");
  assert.equal(payload.get("_method"), "PATCH");
  assert.equal(payload.get("comeDate"), "2026-10-07");
  assert.equal(validateGuest(form), null);
  form.goDate = "2026-10-06";
  assert.equal(validateGuest(form).step, 1);
  form.sectorIds = [];
  assert.equal(validateGuest(form).step, 0);
  assert.equal(guestPayload(form).has("_method"), false);
});
test("guest display handles boolean meal and approval objects", () => {
  assert.equal(hasMeal({ guestMeal: false }), false);
  assert.equal(hasMeal({ guestMeal: "No" }), false);
  assert.equal(hasMeal({ guestMeal: true }), true);
  assert.equal(person({ name: "Admin" }), "Admin");
  assert.equal(
    sectorNames({ sectors: [{ name: "Farm" }, { name: "Office" }] }),
    "Farm · Office"
  );
});
