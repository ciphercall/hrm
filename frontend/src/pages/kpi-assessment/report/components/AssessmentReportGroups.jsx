import Button from "@/components/ui/Button";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { sectorLabelOf } from "../../../../utils/sectorDisplay.js";
import InlineInfo from "./InlineInfo";
import MiniStat from "./MiniStat";
import PercentageIndicator from "./PercentageIndicator";
import RankBadge from "./RankBadge";

// Report group-এর assessment details, employee result ও totals একই জায়গায় render করি।
export default function AssessmentReportGroups({
  report,
  title,
  formatMoney,
  formatPercentage,
  getServiceBillInfo,
  openQuestionDetails,
}) {
  return (
    <>
      {report?.data?.map((group, groupIndex) => (
        <div
          key={group?.resultId || groupIndex}
          className="border border-slate-600 rounded-md overflow-hidden"
        >
          {/* ================================================== */}
          {/* REPORT HEADER */}
          {/* ================================================== */}

          <div className="border-b border-slate-600 px-3 py-2">
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2">
              <div>
                <h5 className="font-semibold text-base leading-tight">
                  {title}
                </h5>

                <div className="text-xs text-primary-500 font-medium mt-0.5">
                  {group?.assessment?.name}
                </div>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
                <InlineInfo label="Date" value={group?.date || "-"} />

                <InlineInfo
                  label="Month"
                  value={group?.assessment?.month || "-"}
                />

                <InlineInfo
                  label="Assessment For"
                  value={group?.assessment?.assessmentFor || "-"}
                />

                <InlineInfo
                  label="Frequency"
                  value={group?.weeklyOrMonthly || "-"}
                />

                <InlineInfo
                  label="Total Mark"
                  value={group?.assessment?.totalMark || 0}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-1 mt-2 pt-2 border-t border-slate-700 text-xs">
              <InlineInfo label="Sector" value={sectorLabelOf(group?.sector)} />

              <InlineInfo
                label="Department"
                value={group?.department?.name || "-"}
              />

              <InlineInfo
                label="Assessed By"
                value={group?.assessedBy || "-"}
              />
            </div>
          </div>

          {/* ================================================== */}
          {/* GROUP SUMMARY */}
          {/* ================================================== */}

          <div className="grid grid-cols-2 md:grid-cols-5 border-b border-slate-600 bg-slate-50/5">
            <MiniStat
              label="Employees"
              value={group?.summary?.employeeCount || 0}
            />

            <MiniStat
              label="Questions"
              value={group?.summary?.questionCount || 0}
            />

            <MiniStat
              label="Average"
              value={formatPercentage(group?.summary?.averagePercentage)}
            />

            <MiniStat
              label="Highest"
              value={formatPercentage(group?.summary?.highestPercentage)}
            />

            <MiniStat
              label="Lowest"
              value={formatPercentage(group?.summary?.lowestPercentage)}
            />
          </div>

          {/* ================================================== */}
          {/* EMPLOYEE RESULT HEADER */}
          {/* ================================================== */}

          <div className="px-3 py-2 border-b border-slate-600 flex items-center justify-between">
            <div>
              <h6 className="text-sm font-semibold">
                Employee Assessment Results
              </h6>

              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                Individual score, percentage and ranking
              </p>
            </div>

            <Button
              text="Question Details"
              icon="heroicons:question-mark-circle"
              className="btn-sm bg-primary-500 print:hidden"
              onClick={() => openQuestionDetails(group)}
            />
          </div>

          {/* ================================================== */}
          {/* EMPLOYEE TABLE */}
          {/* ================================================== */}

          <div className="overflow-x-auto">
            <table className="table-auto w-full min-w-[1200px] text-[12px]">
              <thead className="bg-slate-100 dark:bg-slate-800">
                <tr>
                  {/* SL */}
                  <th className="px-2 py-2 text-center w-[45px]">SL</th>

                  {/* Employee */}
                  <th className="px-3 py-2 text-left min-w-[190px]">
                    Employee
                  </th>

                  {/* Position */}
                  <th className="px-3 py-2 text-left min-w-[170px]">
                    Position
                  </th>

                  <Renderer permissions={[permissions.kAssessmentReport.gross]}>
                    {/* Salary */}
                    <th className="px-2 py-2 text-right whitespace-nowrap">
                      Gross Salary
                    </th>
                  </Renderer>

                  {/* Service Bill */}
                  <th className="px-2 py-2 text-right whitespace-nowrap">
                    Service Bill
                  </th>

                  {/* Questions */}
                  {group?.questions?.map((question) => (
                    <th
                      key={question.key}
                      className="px-2 py-2 text-center min-w-[42px]"
                      title={question.question}
                    >
                      {question.key}
                    </th>
                  ))}

                  {/* Obtained */}
                  <th className="px-2 py-2 text-center whitespace-nowrap">
                    Obtained
                  </th>

                  {/* Total */}
                  <th className="px-2 py-2 text-center">Total</th>

                  {/* Score */}
                  <th className="px-3 py-2 text-center min-w-[120px]">Score</th>

                  {/* Rank */}
                  <th className="px-2 py-2 text-center min-w-[65px]">Rank</th>
                </tr>
              </thead>

              <tbody>
                {group?.employees?.map((employee, index) => {
                  const percentage = Number(employee?.percentage || 0);

                  const serviceBillInfo = getServiceBillInfo(group, employee);

                  return (
                    <tr
                      key={employee?.employeeId || index}
                      className="hover:bg-slate-100/50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* ================================= */}
                      {/* SL */}
                      {/* ================================= */}

                      <td className="border px-2 py-2 text-center text-slate-500 dark:text-slate-400">
                        {index + 1}
                      </td>

                      {/* ================================= */}
                      {/* Employee + Employee ID */}
                      {/* ================================= */}

                      <td className="border px-3 py-2">
                        <div className="font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                          {employee?.employeeName || "-"}
                        </div>

                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
                          ID:{" "}
                          <span className="font-medium">
                            {employee?.employeeCode ||
                              employee?.employeeId ||
                              "-"}
                          </span>
                        </div>
                      </td>

                      {/* ================================= */}
                      {/* Designation + Department */}
                      {/* ================================= */}

                      <td className="border px-3 py-2">
                        <div className="font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap">
                          {employee?.designation?.name || "-"}
                        </div>

                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
                          {employee?.department?.name || "-"}
                        </div>
                      </td>
                      <Renderer
                        permissions={[permissions.kAssessmentReport.gross]}
                      >
                        {/* ================================= */}
                        {/* Gross Salary */}
                        {/* ================================= */}

                        <td className="border px-2 py-2 text-right whitespace-nowrap tabular-nums">
                          {formatMoney(employee?.grossSalary)}
                        </td>
                      </Renderer>
                      {/* ================================= */}
                      {/* Service Bill */}
                      {/* ================================= */}

                      <td
                        className="border px-2 py-2 text-right whitespace-nowrap tabular-nums"
                        title={`Monthly Score: ${serviceBillInfo.percentage.toFixed(
                          2
                        )}% | Required: ${serviceBillInfo.threshold}%`}
                      >
                        <span
                          className={
                            serviceBillInfo.eligible
                              ? "font-semibold text-emerald-500"
                              : "font-semibold text-rose-500"
                          }
                        >
                          {formatMoney(serviceBillInfo.payableServiceBill)}
                        </span>
                      </td>

                      {/* ================================= */}
                      {/* Question Marks */}
                      {/* ================================= */}

                      {group?.questions?.map((question) => (
                        <td
                          key={`${employee?.employeeId}-${question.key}`}
                          className="border px-2 py-2 text-center tabular-nums"
                        >
                          {employee?.marks?.[question.key] ?? 0}
                        </td>
                      ))}

                      {/* ================================= */}
                      {/* Obtained */}
                      {/* ================================= */}

                      <td className="border px-2 py-2 text-center font-semibold tabular-nums">
                        {employee?.obtainedMark}
                      </td>

                      {/* ================================= */}
                      {/* Total */}
                      {/* ================================= */}

                      <td className="border px-2 py-2 text-center text-slate-500 dark:text-slate-300 tabular-nums">
                        {employee?.totalMark}
                      </td>

                      {/* ================================= */}
                      {/* Percentage */}
                      {/* ================================= */}

                      <td className="border px-3 py-2">
                        <PercentageIndicator value={percentage} />
                      </td>

                      {/* ================================= */}
                      {/* Rank */}
                      {/* ================================= */}

                      <td className="border px-2 py-2 text-center">
                        <RankBadge rank={employee?.rank} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              {/* ================================================== */}
              {/* TOTAL ROW */}
              {/* ================================================== */}

              <tfoot className="bg-slate-100 dark:bg-slate-800/80 font-semibold">
                <tr>
                  {/* SL + Employee + Position */}
                  <td
                    colSpan={3}
                    className="border px-3 py-2 text-right font-bold"
                  >
                    Total
                  </td>
                  <Renderer permissions={[permissions.kAssessmentReport.gross]}>
                    {/* Gross Salary Total */}
                    <td className="border px-2 py-2 text-right whitespace-nowrap tabular-nums font-bold">
                      {formatMoney(
                        (group?.employees || []).reduce(
                          (sum, employee) =>
                            sum + (Number(employee?.grossSalary) || 0),
                          0
                        )
                      )}
                    </td>
                  </Renderer>
                  {/* Service Bill Total */}
                  <td className="border px-2 py-2 text-right whitespace-nowrap tabular-nums font-bold">
                    {formatMoney(
                      (group?.employees || []).reduce((sum, employee) => {
                        const serviceBillInfo = getServiceBillInfo(
                          group,
                          employee
                        );

                        return (
                          sum + Number(serviceBillInfo?.payableServiceBill || 0)
                        );
                      }, 0)
                    )}
                  </td>

                  {/* Question Wise Total */}
                  {group?.questions?.map((question) => (
                    <td
                      key={`total-${question.key}`}
                      className="border px-2 py-2 text-center tabular-nums font-bold"
                    >
                      {(group?.employees || []).reduce(
                        (sum, employee) =>
                          sum + (Number(employee?.marks?.[question.key]) || 0),
                        0
                      )}
                    </td>
                  ))}

                  {/* Obtained Total */}
                  <td className="border px-2 py-2 text-center tabular-nums font-bold">
                    {(group?.employees || []).reduce(
                      (sum, employee) =>
                        sum + (Number(employee?.obtainedMark) || 0),
                      0
                    )}
                  </td>

                  {/* Total Possible Mark */}
                  <td className="border px-2 py-2 text-center tabular-nums font-bold">
                    {(group?.employees || []).reduce(
                      (sum, employee) =>
                        sum + (Number(employee?.totalMark) || 0),
                      0
                    )}
                  </td>

                  {/* Average Score */}
                  <td className="border px-3 py-2">
                    <PercentageIndicator
                      value={group?.summary?.averagePercentage || 0}
                    />
                  </td>

                  {/* Rank */}
                  <td className="border px-2 py-2 text-center">-</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ))}
    </>
  );
}
