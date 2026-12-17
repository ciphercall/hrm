// Candidate form-এর ধাপ, field metadata এবং স্থির option-গুলো এক জায়গায় রাখে।
export const groups = [
  {
    title: "Personal & contact",
    description: "Enter the candidate’s identity and contact information.",
    fields: [
      ["firstName", "First name", "text", true],
      ["lastName", "Last name", "text", true],
      ["email", "Email", "email"],
      ["phoneNumber", "Phone number", "tel", true],
      ["birthDate", "Date of birth", "date", true],
      ["gender", "Gender", "select", true],
      ["fathersName", "Father’s name", "text", true],
      ["mothersName", "Mother’s name", "text", true],
      ["familyNumber", "Family number", "tel"],
    ],
  },
  {
    title: "Recruitment & qualifications",
    description:
      "Choose a circular and record education, experience and documents.",
    fields: [
      ["circularId", "Recruitment circular", "select", true],
      ["education", "Education", "select", true],
      ["experience", "Experience", "text", true],
      ["expectedSalary", "Expected salary", "text"],
      ["cvFile", "CV file", "file"],
      ["image", "Candidate photo", "file"],
    ],
  },
  {
    title: "Address & identification",
    description: "Complete the candidate’s identification and addresses.",
    fields: [
      ["maritalStatus", "Marital status", "select", true],
      ["bloodGroup", "Blood group", "select"],
      ["nid", "NID number", "text"],
      ["presentAddress", "Present address", "textarea", true],
      ["permanentAddress", "Permanent address", "textarea"],
    ],
  },
];
export const empty = () =>
  Object.fromEntries(
    [
      ...groups.flatMap((group) =>
        group.fields
          .filter((field) => field[2] !== "file")
          .map((field) => field[0])
      ),
      "crBy",
      "status",
    ].map((key) => [key, ""])
  );
export const optionsOf = (values) =>
  values.map((value) => ({ value, label: value }));
export const staticChoices = {
  gender: optionsOf(["Male", "Female"]),
  maritalStatus: optionsOf(["Single", "Married", "Divorced", "Widowed"]),
  bloodGroup: optionsOf(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]),
  education: optionsOf([
    "DVM",
    "AH",
    "MSc",
    "MSS",
    "MBA",
    "MA",
    "Diploma",
    "EEE",
    "CSE",
    "BSc",
    "BSS",
    "BBA",
    "BA",
    "HSC/Alim/Diploma",
    "SSC/Dakhil/Vocational",
    "JSC/JDC",
    "PSC",
    "Illiterate",
  ]),
};
