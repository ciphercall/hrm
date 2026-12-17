import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { checkInBreakdownLines } from "@/pages/attendance/teamAttendanceFields";

function formatMinutes(totalMins) {
  if (totalMins == null || Number.isNaN(totalMins)) return "—";
  const m = Math.max(0, Math.round(Number(totalMins)));
  const h = Math.floor(m / 60);
  const min = m % 60;
  if (h <= 0) return `${min}m`;
  return `${h}h ${min}m`;
}

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function employeeBlockText(emp) {
  const name = String(emp?.employeeName ?? "");
  const des = emp?.designationName?.trim() ? emp.designationName.trim() : "—";
  const join = formatDate(emp?.joiningDate);
  return `${name}\n${des}\nJoined: ${join}`;
}

function attendanceSummaryText(emp) {
  const s = emp?.summary ?? {};
  return [
    `Present: ${s.presentCount ?? 0}`,
    `Leave: ${s.leaveCount ?? 0}`,
    `Holiday: ${s.holidayCount ?? 0}`,
    `Absent: ${s.absentCount ?? 0}`,
  ].join("\n");
}

// Shares the grid/CSV breakdown definition so PDF counts always match the page.
function checkInBreakdownText(emp) {
  return checkInBreakdownLines(emp).join("\n");
}

function fullEmployeeMetaText(emp) {
  const s = emp?.summary ?? {};
  const des = emp?.designationName?.trim() ? emp.designationName.trim() : "—";
  const join = formatDate(emp?.joiningDate);
  return [
    `Designation: ${des}`,
    `Joined: ${join}`,
    `Total working days: ${s.totalWorkingDays ?? 0}`,
    `Present: ${s.presentCount ?? 0} | Leave: ${s.leaveCount ?? 0} | Holiday: ${s.holidayCount ?? 0} | Absent: ${s.absentCount ?? 0}`,
  ].join("\n");
}

const summaryStyles = StyleSheet.create({
  page: {
    padding: 36,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#111",
  },
  title: { fontSize: 14, fontFamily: "Helvetica-Bold", marginBottom: 6 },
  meta: { fontSize: 9, color: "#333", marginBottom: 8 },
  metaNote: {
    fontSize: 8,
    color: "#555",
    marginBottom: 14,
  },
  table: { borderWidth: 1, borderColor: "#222" },
  row: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#222",
    alignItems: "stretch",
  },
  rowHead: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#222",
    backgroundColor: "#f0f0f0",
    alignItems: "stretch",
  },
  colEmp: {
    width: "26%",
    paddingHorizontal: 5,
    paddingVertical: 4,
    justifyContent: "center",
  },
  colDays: {
    width: "9%",
    paddingHorizontal: 4,
    paddingVertical: 4,
    justifyContent: "center",
  },
  colBreak: {
    width: "18%",
    paddingHorizontal: 4,
    paddingVertical: 4,
    justifyContent: "center",
  },
  colNum: {
    width: "13%",
    paddingHorizontal: 4,
    paddingVertical: 4,
    justifyContent: "center",
  },
  colNumSm: {
    width: "8%",
    paddingHorizontal: 4,
    paddingVertical: 4,
    justifyContent: "center",
  },
  colAtt: {
    width: "26%",
    paddingHorizontal: 5,
    paddingVertical: 4,
    justifyContent: "center",
  },
  headText: { fontFamily: "Helvetica-Bold", fontSize: 7 },
  headNum: { fontFamily: "Helvetica-Bold", fontSize: 7, textAlign: "right" },
  cellText: { fontSize: 7 },
  cellNum: { fontSize: 7, textAlign: "right" },
  cellAtt: { fontSize: 6.5, lineHeight: 1.35 },
  cellBreak: { fontSize: 6.5, lineHeight: 1.35 },
  continuedBanner: {
    fontSize: 9,
    color: "#444",
    marginBottom: 10,
    fontFamily: "Helvetica-Bold",
  },
});

const fullStyles = StyleSheet.create({
  page: {
    padding: 28,
    fontFamily: "Helvetica",
    fontSize: 8,
    color: "#111",
  },
  title: { fontSize: 12, fontFamily: "Helvetica-Bold", marginBottom: 4 },
  meta: { fontSize: 8, color: "#333", marginBottom: 6 },
  metaNote: {
    fontSize: 7,
    color: "#555",
    marginBottom: 10,
  },
  empTitle: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    marginTop: 10,
    marginBottom: 2,
    borderBottomWidth: 1,
    borderBottomColor: "#888",
    paddingBottom: 2,
  },
  empMeta: {
    fontSize: 7,
    color: "#333",
    marginBottom: 6,
    lineHeight: 1.35,
  },
  table: { borderWidth: 1, borderColor: "#222" },
  row: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#444",
    minHeight: 14,
    alignItems: "center",
  },
  rowHead: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#222",
    backgroundColor: "#f0f0f0",
    minHeight: 16,
    alignItems: "center",
  },
  cDate: { width: "16%", paddingHorizontal: 3, paddingVertical: 2 },
  cIn: { width: "19%", paddingHorizontal: 3, paddingVertical: 2 },
  cOut: { width: "19%", paddingHorizontal: 3, paddingVertical: 2 },
  cWork: {
    width: "18%",
    paddingHorizontal: 3,
    paddingVertical: 2,
    textAlign: "right",
  },
  cType: { width: "28%", paddingHorizontal: 3, paddingVertical: 2 },
  headText: { fontFamily: "Helvetica-Bold", fontSize: 7 },
  cellText: { fontSize: 7 },
  cellTextBold: { fontSize: 7, fontFamily: "Helvetica-Bold" },
  continuedBanner: {
    fontSize: 8,
    color: "#444",
    marginBottom: 8,
    fontFamily: "Helvetica-Bold",
  },
});

function SummaryPage({ meta, employees }) {
  const isContinuation = Boolean(meta.continuation);

  return (
    <Page size="A4" orientation="portrait" style={summaryStyles.page} wrap>
      {!isContinuation ? (
        <View key="summary-header">
          <Text style={summaryStyles.title}>
            {meta.title ?? "Attendance details"}
          </Text>
          <Text style={summaryStyles.meta}>
            Sector: {meta.sectorLabel ?? "All"} | Period: {meta.dateFrom} –{" "}
            {meta.dateTo} | Office start: {meta.officeStart ?? "—"} | Tolerance:{" "}
            {meta.toleranceMinutes ?? "—"} min | Printed: {meta.printedAt}
          </Text>
          {meta.paginationNote ? (
            <Text style={summaryStyles.metaNote}>{meta.paginationNote}</Text>
          ) : null}
        </View>
      ) : meta.continuationNote ? (
        <Text style={summaryStyles.continuedBanner}>
          {meta.continuationNote}
        </Text>
      ) : null}

      <View style={summaryStyles.table}>
        <View style={summaryStyles.rowHead}>
          <View style={summaryStyles.colEmp}>
            <Text style={summaryStyles.headText}>Employee</Text>
          </View>
          <View style={summaryStyles.colDays}>
            <Text style={summaryStyles.headNum}>Work days</Text>
          </View>
          <View style={summaryStyles.colBreak}>
            <Text style={summaryStyles.headText}>Check-in Breakdown</Text>
          </View>
          <View style={summaryStyles.colNum}>
            <Text style={summaryStyles.headNum}>Work time</Text>
          </View>
          <View style={summaryStyles.colNumSm}>
            <Text style={summaryStyles.headNum}>Late #</Text>
          </View>
          <View style={summaryStyles.colAtt}>
            <Text style={summaryStyles.headText}>Attendance</Text>
          </View>
        </View>
        {(employees ?? []).map((emp) => (
          <View key={emp.employeeId} style={summaryStyles.row}>
            <View style={summaryStyles.colEmp}>
              <Text style={summaryStyles.cellText}>
                {employeeBlockText(emp)}
              </Text>
            </View>
            <View style={summaryStyles.colDays}>
              <Text style={summaryStyles.cellNum}>
                {emp.summary?.totalWorkingDays ?? 0}
              </Text>
            </View>
            <View style={summaryStyles.colBreak}>
              <Text style={summaryStyles.cellBreak}>
                {checkInBreakdownText(emp)}
              </Text>
            </View>
            <View style={summaryStyles.colNum}>
              <Text style={summaryStyles.cellNum}>
                {formatMinutes(emp.summary?.totalWorkingMinutes)}
              </Text>
            </View>
            <View style={summaryStyles.colNumSm}>
              <Text style={summaryStyles.cellNum}>
                {emp.summary?.lateCount ?? 0}
              </Text>
            </View>
            <View style={summaryStyles.colAtt}>
              <Text style={summaryStyles.cellAtt}>
                {attendanceSummaryText(emp)}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </Page>
  );
}

function FullPages({ meta, employees }) {
  const isContinuation = Boolean(meta.continuation);

  return (
    <Page size="A4" orientation="landscape" style={fullStyles.page} wrap>
      {!isContinuation ? (
        <View key="full-header">
          <Text style={fullStyles.title}>
            {meta.title ?? "Attendance details"}
          </Text>
          <Text style={fullStyles.meta}>
            Sector: {meta.sectorLabel ?? "All"} | Period: {meta.dateFrom} –{" "}
            {meta.dateTo} | Office start: {meta.officeStart ?? "—"} | Tolerance:{" "}
            {meta.toleranceMinutes ?? "—"} min | Printed: {meta.printedAt}
          </Text>
          {meta.paginationNote ? (
            <Text style={fullStyles.metaNote}>{meta.paginationNote}</Text>
          ) : null}
        </View>
      ) : meta.continuationNote ? (
        <Text style={fullStyles.continuedBanner}>{meta.continuationNote}</Text>
      ) : null}

      {(employees ?? []).map((emp) => (
        <View key={emp.employeeId}>
          <Text style={fullStyles.empTitle}>{emp.employeeName}</Text>
          <Text style={fullStyles.empMeta}>{fullEmployeeMetaText(emp)}</Text>
          <View style={fullStyles.table}>
            <View style={fullStyles.rowHead}>
              <Text style={[fullStyles.cDate, fullStyles.headText]}>Date</Text>
              <Text style={[fullStyles.cIn, fullStyles.headText]}>In</Text>
              <Text style={[fullStyles.cOut, fullStyles.headText]}>Out</Text>
              <Text style={[fullStyles.cWork, fullStyles.headText]}>Work</Text>
              <Text style={[fullStyles.cType, fullStyles.headText]}>Type</Text>
            </View>
            {(emp.dailyRows ?? []).map((r) => {
              const typeLower = String(r.attendanceType ?? "").toLowerCase();
              const isHoliday = typeLower === "holiday";
              const stored = Number(r.lateMinutes ?? 0);
              const dyn = Number(r.dynamicLateMinutes ?? 0);
              const isLate = !isHoliday && (stored > 0 || dyn > 0);
              const rowBg = isHoliday
                ? { backgroundColor: "#fecaca" }
                : isLate
                  ? { backgroundColor: "#ffedd5" }
                  : {};
              const cellStyle = isLate
                ? fullStyles.cellTextBold
                : fullStyles.cellText;
              return (
                <View
                  key={`${emp.employeeId}-${r.date}`}
                  style={[fullStyles.row, rowBg]}
                >
                  <Text style={[fullStyles.cDate, cellStyle]}>
                    {formatDate(r.date)}
                  </Text>
                  <Text style={[fullStyles.cIn, cellStyle]}>
                    {formatDateTime(r.inTime)}
                  </Text>
                  <Text style={[fullStyles.cOut, cellStyle]}>
                    {formatDateTime(r.outTime)}
                  </Text>
                  <Text style={[fullStyles.cWork, cellStyle]}>
                    {formatMinutes(r.workMinutes)}
                  </Text>
                  <Text style={[fullStyles.cType, cellStyle]}>
                    {r.attendanceType ?? "—"}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </Page>
  );
}

/**
 * React-PDF document for team attendance (summary table vs per-employee daily detail).
 */
export default function TeamAttendancePdfDocument({ mode, employees, meta }) {
  const isFull = mode === "full";

  return (
    <Document>
      {isFull ? (
        <FullPages meta={meta} employees={employees} />
      ) : (
        <SummaryPage meta={meta} employees={employees} />
      )}
    </Document>
  );
}
