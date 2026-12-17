import assert from "node:assert/strict";
import {
  generatePassword,
  validateOnboard,
  buildOnboardPayload,
  employeeOptions,
  credentialDownloadPairs,
} from "../src/pages/users/userOnboardFields.js";

const password = generatePassword();
assert.equal(password.length, 12);
assert.match(password, /^[A-HJ-NP-Za-km-np-z2-9]+$/);
assert.notEqual(generatePassword(), generatePassword());

assert.deepEqual(validateOnboard({}), {
  name: "Full name is required.",
  email: "Email address is required.",
  password: "Password is required.",
  employeeId: "Select the employee this account belongs to.",
});

assert.equal(
  validateOnboard({
    name: "Rakib",
    email: "not-an-email",
    password: "short",
    employeeId: "4",
  }).email,
  "Enter a valid email address."
);

assert.equal(
  validateOnboard({
    name: "Rakib",
    email: "rakib@example.com",
    password: "1234567",
    employeeId: "4",
  }).password,
  "Password must be at least 8 characters."
);

assert.deepEqual(
  validateOnboard({
    name: "Rakib",
    email: "rakib@example.com",
    password: "SecretPass123",
    employeeId: "4",
    mobileAppAccess: true,
  }),
  {}
);

assert.deepEqual(
  buildOnboardPayload({
    name: "  Rakib  ",
    username: "",
    email: " Rakib@Example.com ",
    password: "SecretPass123",
    employeeId: 4,
    mobileAppAccess: 1,
  }),
  {
    name: "Rakib",
    username: "",
    email: "Rakib@Example.com",
    password: "SecretPass123",
    employeeId: "4",
    mobileAppAccess: true,
  }
);

assert.deepEqual(
  employeeOptions(
    [
      { id: 1, first_name: "A", last_name: "B", emp_id: "emp-1" },
      { id: 2, first_name: "C", last_name: "D", emp_id: "emp-2" },
    ],
    ["2"]
  ),
  [{ value: "1", label: "A B (emp-1)" }]
);

assert.deepEqual(
  credentialDownloadPairs({
    downloads: {
      arm64: { label: "Modern", url: "https://hrm/app/arm64", file: "a.apk" },
      armv7: { label: "Older", url: "https://hrm/app/armv7", file: "b.apk" },
    },
  }).map((entry) => entry.key),
  ["arm64", "armv7"]
);

assert.deepEqual(credentialDownloadPairs({ downloads: {} }), []);

console.log("User onboarding field checks passed.");
