/**
 * Sector attendance summary পেজের দৃশ্যমান লেখা এক জায়গায় রাখে।
 *
 * Sector option label ও report title সবসময় `Name (code)` ফরম্যাটে আসে
 * (hook-এ `sectorLabel` ব্যবহার করা হয়), তাই print title-এ sector code
 * আলাদা করে যোগ করার দরকার নেই।
 */
export const sectorSummaryContent = {
  title: "SECTOR ATTENDANCE SUMMARY",
  description:
    "Daily attendance and totals for your selected sector and date range.",
  filterTitle: "Find sector attendance",
  sector: "Sector",
  sectorPlaceholder: "Select a sector",
  fromDate: "From date",
  toDate: "To date",
  notRecorded: "Not recorded",
  printOpen: "Print Viewer",
  printClose: "Close Print",
  printLoading: "Preparing print viewer…",
  printTitle: "Sector Attendance Summary",
  printFilename: "sector-attendance-summary.pdf",
  attendanceOverview: "Attendance Overview",
  employee: "Employee",
  employees: "Employees",
  selectToLoad: "Select a sector and search to load attendance.",
  emptyLoaded: "No attendance records found for this sector and date range.",
  emptyUnloaded: "Select a sector and date range, then click Search.",
  employeeCount: "Employees",
  retry: "Retry",
  sectorLoadError: "Unable to load sectors. Please retry.",
  attendanceLoadError:
    "Unable to load attendance. Previously loaded records have been kept.",
  selectSectorError: "Please select a sector.",
  dateRangeError:
    "Choose a valid date range. From date must be before or equal to To date.",
};
