// Interview steps, score fields ও fixed recommendation choices সংজ্ঞায়িত করে।
export const scoreKeys = [
  "mcqMarks",
  "writtenMarks",
  "vivaMarks",
  "leadership",
  "attitudeEnergy",
  "computerKnowledge",
  "maturity",
];
export const groups = [
  {
    title: "Interview information",
    description: "Choose the candidate, team and interview schedule.",
    fields: [
      ["candidateCode", "Candidate", "select", true],
      ["companyId", "Company", "select"],
      ["sectorId", "Sector", "select"],
      ["designationId", "Job position", "select"],
      ["interviewDate", "Interview date", "date", true],
      ["interviewer", "Interviewer", "text", true],
    ],
  },
  {
    title: "Assessment & marks",
    description:
      "Each assessment is scored out of 10. The total is calculated automatically.",
    fields: [
      ["mcqMarks", "Practical marks (10)", "number"],
      ["writtenMarks", "Written marks (10)", "number"],
      ["vivaMarks", "Viva marks (10)", "number", true],
      ["leadership", "Leadership (10)", "number"],
      ["attitudeEnergy", "Attitude & energy (10)", "number"],
      ["computerKnowledge", "Computer knowledge (10)", "number", true],
      ["maturity", "Maturity (10)", "number", true],
      ["selection", "Strength / weakness", "textarea", true],
    ],
  },
  {
    title: "Salary & decision",
    description:
      "Record experience, salary expectations and your recommendation.",
    fields: [
      ["workExperience", "Work experience", "text", true],
      ["expectedSalary", "Expected salary", "text"],
      ["selectedSalary", "Selected salary", "text", true],
      ["facility", "Facilities", "text"],
      ["recommendation", "Recommendation", "select"],
      ["note", "Notes", "textarea"],
    ],
  },
];
export const empty = () =>
  Object.fromEntries(
    [
      ...groups.flatMap((group) => group.fields.map((field) => field[0])),
      "jobPosition",
      "status",
      "crBy",
      "appBy",
    ].map((key) => [key, ""])
  );
export const recommendations = [
  "Recommended",
  "Highly Recommended",
  "In Consideration",
  "Not Recommended",
  "Offer recommended",
].map((label) => ({
  value: label.toLowerCase(),
  label,
}));
