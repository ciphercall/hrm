import { employeeFacilityContent } from "./content";

const { steps, choices } = employeeFacilityContent.form;

/** Boolean input-গুলোকে API payload-এ আলাদা format-এ পাঠানোর key নির্ধারণ করে। */
export const facilityBooleanKeys = [
  "isFromFarm",
  "isSalesPerson",
  "pf",
  "loanF",
  "mess",
  "quarter",
];

/** Android app user block-এর boolean field-গুলো 1/0 হিসেবে পাঠানো হয়। */
export const appUserBooleanKeys = [
  "appUserEnabled",
  "appUserMobileAccess",
  "appUserResetPassword",
];

/** সব ধাপের field ধরে add/edit form-এর প্রাথমিক state বানায়। */
export function emptyEmployeeFacilityForm() {
  const form = Object.fromEntries(
    [
      ...steps.flatMap((step) => step.fields.map(([key]) => key)),
      "crBy",
      "appBy",
      "status",
      "appUserEmail",
      "appUserPassword",
    ].map((key) => [key, facilityBooleanKeys.includes(key) ? false : ""])
  );

  form.appUserEnabled = false;
  form.appUserMobileAccess = true;
  form.appUserResetPassword = false;

  return form;
}

/** স্থির employee type ও payment method-কে select option shape-এ রূপান্তর করে। */
export function makeFacilityFormChoices() {
  return Object.fromEntries(
    Object.entries(choices).map(([key, values]) => [
      key,
      values.map((value) => ({ value, label: value })),
    ])
  );
}
