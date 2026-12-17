/** Attendance form-এর fixed option ও context key logic এখানে থাকে। */
export const meditationOptions = ["Present", "Authorized Absence", "Absent"];

// Sector, shift ও date একই হলে সেই attendance batch-কে একই context ধরা হয়।
export const attendanceContextKey = (context) =>
  JSON.stringify([context.sectorId, context.shiftId, context.date]);

// যেসব employee-র কাছে ZKTeco in/out punch আছে তাদের সংখ্যা গোনে।
export const zktecoPunchCount = (employees) =>
  employees.filter((employee) =>
    employee.attendance?.some((entry) => entry.check_in || entry.check_out)
  ).length;
