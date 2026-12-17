import assert from "node:assert/strict";
import {
  isNotificationError,
  statusUpdateError,
  escapeValidationMessage,
} from "../src/components/ui/statusUpdateError.js";
const error = {
  response: {
    data: {
      message:
        "cURL error: https://sms.example/send?contacts=01234567895&senderid=123&msg=Dear+candidate",
    },
  },
};
assert.equal(isNotificationError(error), true);
assert.ok(!statusUpdateError(error).includes("01234567895"));
assert.ok(!statusUpdateError(error).includes("https://"));
assert.equal(
  statusUpdateError({ message: "Not permitted to change this status." }),
  "Not permitted to change this status."
);
assert.equal(
  statusUpdateError({ message: "SQLSTATE database detail" }),
  "Unable to update status. Please try again."
);
assert.equal(escapeValidationMessage("<img src=x>"), "&lt;img src=x&gt;");
console.log("Status error notification and safe-message checks passed.");
