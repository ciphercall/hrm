import permissions from "@/constant/permissions";
import { sectorLabelOf } from "../../../../utils/sectorDisplay.js";
import AssessmentPrintEmployeeTable from "./AssessmentPrintEmployeeTable";

// প্রতিটি assessment group-এর employee marks, summary ও question reference print-এ দেখায়।
const AssessmentPrintReportGroups = ({
  report,
  title,
  formatMoney,
  formatPercentage,
  getPayableServiceBill,
  getEmployeePercentage,
  getGroupPayableServiceBill,
  serviceBillMinPercentage,
}) => (
  <>
    {report?.data?.map((group, groupIndex) => (
      <div
        key={group?.resultId || groupIndex}
        className="assessment-report-section"
      >
        {/* ============================================== */}
        {/* ASSESSMENT INFORMATION */}
        {/* ============================================== */}

        <div className="assessment-group-info">
          <div className="assessment-group-title">
            {group?.assessment?.name || title}

            <div className="assessment-group-month">
              {group?.assessment?.month || "-"}
            </div>
          </div>

          <table className="assessment-info-table">
            <tbody>
              <tr>
                <InfoCell label="Date" value={group?.date || "-"} />

                <InfoCell label="Sector" value={sectorLabelOf(group?.sector)} />

                <InfoCell
                  label="Department"
                  value={group?.department?.name || "-"}
                />

                <InfoCell
                  label="Assessment For"
                  value={group?.assessment?.assessmentFor || "-"}
                />
              </tr>

              <tr>
                <InfoCell
                  label="Weekly/Monthly"
                  value={group?.weeklyOrMonthly || "-"}
                />

                <InfoCell
                  label="Total Mark"
                  value={group?.assessment?.totalMark || 0}
                />

                <InfoCell
                  label="Questions"
                  value={group?.summary?.questionCount || 0}
                />

                <InfoCell
                  label="Assessed By"
                  value={group?.assessedBy || "-"}
                />
              </tr>
            </tbody>
          </table>
        </div>

        {/* ============================================== */}
        {/* EMPLOYEE RESULT TABLE */}
        {/* ============================================== */}

        <AssessmentPrintEmployeeTable
          group={group}
          formatMoney={formatMoney}
          formatPercentage={formatPercentage}
          getPayableServiceBill={getPayableServiceBill}
          getEmployeePercentage={getEmployeePercentage}
          getGroupPayableServiceBill={getGroupPayableServiceBill}
          serviceBillMinPercentage={serviceBillMinPercentage}
        />

        {/* ============================================== */}
        {/* SERVICE BILL SUMMARY */}
        {/* ============================================== */}

        <table className="print-table service-bill-summary">
          <tbody>
            <tr>
              <SummaryCell
                label="Service Bill Min"
                value={`${serviceBillMinPercentage}%`}
              />

              <SummaryCell
                label="Eligible"
                value={
                  group?.summary?.serviceBillEligibleEmployees ??
                  (group?.employees || []).filter(
                    (employee) => employee?.serviceBillEligible === true
                  ).length
                }
              />

              <SummaryCell
                label="Not Eligible"
                value={
                  group?.summary?.serviceBillNotEligibleEmployees ??
                  (group?.employees || []).filter(
                    (employee) => employee?.serviceBillEligible === false
                  ).length
                }
              />

              <SummaryCell
                label="Payable Service Bill"
                value={formatMoney(getGroupPayableServiceBill(group))}
              />
            </tr>
          </tbody>
        </table>

        {/* ============================================== */}
        {/* GROUP SUMMARY */}
        {/* ============================================== */}

        <table className="print-table group-summary">
          <tbody>
            <tr>
              <SummaryCell
                label="Employees"
                value={group?.summary?.employeeCount || 0}
              />

              <SummaryCell
                label="Questions"
                value={group?.summary?.questionCount || 0}
              />

              <SummaryCell
                label="Average"
                value={formatPercentage(group?.summary?.averagePercentage)}
              />

              <SummaryCell
                label="Highest"
                value={formatPercentage(group?.summary?.highestPercentage)}
              />

              <SummaryCell
                label="Lowest"
                value={formatPercentage(group?.summary?.lowestPercentage)}
              />
            </tr>
          </tbody>
        </table>

        {/* ============================================== */}
        {/* QUESTION REFERENCE */}
        {/* ============================================== */}

        {group?.questionSummary?.length > 0 ? (
          <div className="question-reference">
            <div className="question-reference-title">Question Reference</div>

            <table className="question-reference-table">
              <thead>
                <tr>
                  <th
                    style={{
                      width: "45px",
                    }}
                  >
                    Q
                  </th>

                  <th
                    style={{
                      textAlign: "left",
                    }}
                  >
                    Question
                  </th>

                  <th
                    style={{
                      width: "90px",
                    }}
                  >
                    Full Mark
                  </th>

                  <th
                    style={{
                      width: "90px",
                    }}
                  >
                    Avg. Mark
                  </th>

                  <th
                    style={{
                      width: "90px",
                    }}
                  >
                    Avg. %
                  </th>
                </tr>
              </thead>

              <tbody>
                {group?.questionSummary?.map((item, index) => (
                  <tr key={item?.key || index}>
                    <td
                      style={{
                        textAlign: "center",
                        fontWeight: 700,
                      }}
                    >
                      {item?.key}
                    </td>

                    <td>{item?.question || "-"}</td>

                    <td
                      style={{
                        textAlign: "center",
                      }}
                    >
                      {item?.fullMark ?? 0}
                    </td>

                    <td
                      style={{
                        textAlign: "center",
                      }}
                    >
                      {item?.averageMark ?? 0}
                    </td>

                    <td
                      style={{
                        textAlign: "center",
                      }}
                    >
                      {formatPercentage(item?.averagePercentage)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {/* ============================================== */}
        {/* GROUP FOOTER */}
        {/* ============================================== */}

        <div className="report-group-footer">
          <span>Assessment Result ID: {group?.resultId || "-"}</span>

          <span>Service Bill Rule: {serviceBillMinPercentage}%</span>

          <span>Generated by HRM ERP</span>
        </div>
      </div>
    ))}

    {/* ==================================================== */}
  </>
);

// Assessment তথ্যের label ও value এক টেবিল ঘরে দেখায়।
const InfoCell = ({ label, value }) => (
  <td>
    <span className="info-label">{label}:</span> {value}
  </td>
);

export default AssessmentPrintReportGroups;
