import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";

// Employee-wise marks, payable bill এবং total row-কে report table-এ সাজায়।
const AssessmentPrintEmployeeTable = ({
  group,
  formatMoney,
  formatPercentage,
  getPayableServiceBill,
  getEmployeePercentage,
  getGroupPayableServiceBill,
  serviceBillMinPercentage,
}) => (
  <table className="employee-result-table">
    <thead>
      <tr>
        <th className="employee-sl">SL</th>

        <th className="employee-name-col">Employee</th>

        <th className="employee-position-col">Position</th>

        <Renderer permissions={[permissions.kAssessmentReport.gross]}>
          <th className="employee-money-col">Gross Salary</th>
        </Renderer>

        <th className="employee-money-col">Service Bill</th>

        {group?.questions?.map((question) => (
          <th
            key={question?.key}
            className="employee-question-col"
            title={question?.question}
          >
            {question?.key}
          </th>
        ))}

        <th className="employee-result-col">Obt.</th>

        <th className="employee-result-col">Total</th>

        <th className="employee-result-col">M.%</th>

        <th className="employee-result-col">Rank</th>
      </tr>
    </thead>

    <tbody>
      {group?.employees?.map((employee, index) => {
        const payableServiceBill = getPayableServiceBill(employee);

        const employeePercentage = getEmployeePercentage(employee);

        const serviceBillEligible =
          employee?.serviceBillEligible !== undefined
            ? employee.serviceBillEligible
            : employeePercentage >= Number(serviceBillMinPercentage);

        return (
          <tr key={employee?.employeeId || index}>
            {/* SL */}

            <td className="employee-sl">{index + 1}</td>

            {/* Employee */}

            <td className="employee-name-col">
              <div className="employee-name">
                {employee?.employeeName || "-"}
              </div>

              <div className="employee-code">
                ID: {employee?.employeeCode || employee?.employeeId || "-"}
              </div>
            </td>

            {/* Position */}

            <td className="employee-position-col">
              <div className="employee-designation">
                {employee?.designation?.name || "-"}
              </div>

              <div className="employee-department">
                {employee?.department?.name || "-"}
              </div>
            </td>

            {/* Gross Salary */}

            <Renderer permissions={[permissions.kAssessmentReport.gross]}>
              <td className="employee-money-col">
                {formatMoney(employee?.grossSalary)}
              </td>
            </Renderer>

            {/* Payable Service Bill */}

            <td className="employee-money-col">
              <strong
                className={
                  serviceBillEligible
                    ? "service-bill-qualified"
                    : "service-bill-not-qualified"
                }
              >
                {formatMoney(payableServiceBill)}
              </strong>
            </td>

            {/* Q1 Q2 Q3 ... */}

            {group?.questions?.map((question) => (
              <td
                key={`${employee?.employeeId}-${question?.key}`}
                className="employee-question-col"
              >
                {employee?.marks?.[question?.key] ?? 0}
              </td>
            ))}

            {/* Obtained */}

            <td className="employee-result-col">
              <strong>{employee?.obtainedMark ?? 0}</strong>
            </td>

            {/* Total */}

            <td className="employee-result-col">{employee?.totalMark ?? 0}</td>

            {/* Monthly Percentage */}

            <td className="employee-result-col">
              <strong>{formatPercentage(employeePercentage)}</strong>
            </td>

            {/* Rank */}

            <td className="employee-result-col">
              <strong>{employee?.rank ? `#${employee.rank}` : "-"}</strong>
            </td>
          </tr>
        );
      })}
    </tbody>

    {/* ============================================ */}
    {/* TOTAL ROW */}
    {/* ============================================ */}

    <tfoot>
      <tr className="employee-total-row">
        {/* Employee columns */}

        <td colSpan={3} className="employee-total-label">
          Total
        </td>

        {/* Gross Salary Total */}

        <Renderer permissions={[permissions.kAssessmentReport.gross]}>
          <td className="employee-money-col">
            <strong>
              {formatMoney(
                (group?.employees || []).reduce(
                  (total, employee) =>
                    total + (Number(employee?.grossSalary) || 0),
                  0
                )
              )}
            </strong>
          </td>
        </Renderer>

        {/* Service Bill Total */}

        <td className="employee-money-col">
          <strong>{formatMoney(getGroupPayableServiceBill(group))}</strong>
        </td>

        {/* Question Wise Total */}

        {group?.questions?.map((question) => (
          <td key={`total-${question?.key}`} className="employee-question-col">
            <strong>
              {(group?.employees || []).reduce(
                (total, employee) =>
                  total + (Number(employee?.marks?.[question?.key]) || 0),
                0
              )}
            </strong>
          </td>
        ))}

        {/* Obtained Total */}

        <td className="employee-result-col">
          <strong>
            {(group?.employees || []).reduce(
              (total, employee) =>
                total + (Number(employee?.obtainedMark) || 0),
              0
            )}
          </strong>
        </td>

        {/* Possible Total */}

        <td className="employee-result-col">
          <strong>
            {(group?.employees || []).reduce(
              (total, employee) => total + (Number(employee?.totalMark) || 0),
              0
            )}
          </strong>
        </td>

        {/* Average Monthly Percentage */}

        <td className="employee-result-col">
          <strong>
            {formatPercentage(
              group?.employees?.length
                ? (group?.employees || []).reduce(
                    (total, employee) =>
                      total + getEmployeePercentage(employee),
                    0
                  ) / group.employees.length
                : 0
            )}
          </strong>
        </td>

        {/* Rank */}

        <td className="employee-result-col">
          <strong>-</strong>
        </td>
      </tr>
    </tfoot>
  </table>
);

export default AssessmentPrintEmployeeTable;
