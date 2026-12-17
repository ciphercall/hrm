import { useEffect, useState } from "react";
import { Dialog } from "@headlessui/react";
import { lazy, Suspense } from "react";
import Icon from "@/components/ui/Icon";
import { dateLabel } from "../../attendanceFields";
import { employeeLabel } from "../../totalSummaryFields";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Detail dialog-তে নির্বাচিত employee-র report row-কে table আকারে দেখায়।
function SummaryTable({ data, columns }) {
  return (
    <div className="total-summary-view-table">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {columns.map((column) => (
              <td key={column.key}>
                {column.lines(data).map((line, index) => (
                  <div key={index}>{line}</div>
                ))}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// Employee detail ও তার print view একই dialog-তে দেখায়।
export default function AttendanceSummaryDialog({
  row,
  onClose,
  columns,
  canPrint,
  summarySections,
  dutyDateSections,
}) {
  const [print, setPrint] = useState(false);
  // নতুন employee নির্বাচন হলে আগের employee-র print view বন্ধ করে।
  useEffect(() => setPrint(false), [row]);

  return (
    <Dialog open={!!row} onClose={onClose} className="total-summary-modal">
      <div className="total-summary-backdrop" aria-hidden="true" />
      <div className="total-summary-modal-position">
        <Dialog.Panel className="total-summary-panel">
          <header>
            <div>
              <Dialog.Title>
                {row ? employeeLabel(row) : "Employee details"}
              </Dialog.Title>
              <Dialog.Description>
                Attendance, leave balance and extra duty dates.
              </Dialog.Description>
            </div>
            <button
              type="button"
              className="employee-button"
              onClick={onClose}
              aria-label="Close employee details"
            >
              <Icon icon="heroicons:x-mark" />
            </button>
          </header>
          {row && (
            <>
              {canPrint && (
                <button
                  type="button"
                  className="employee-button"
                  onClick={() => setPrint((current) => !current)}
                >
                  <Icon icon="heroicons:printer" />
                  {print ? "Close employee print" : "Print employee"}
                </button>
              )}
              {print ? (
                <Suspense
                  fallback={<p role="status">Preparing employee print…</p>}
                >
                  <TablePdfViewer
                    title={`Attendance Summary · ${employeeLabel(row)}`}
                    filename={`attendance-summary-${row.id}.pdf`}
                    columns={columns}
                    data={[row]}
                    recordSections={dutyDateSections}
                    getRowLabel={employeeLabel}
                    summarySections={summarySections}
                  />
                </Suspense>
              ) : (
                <>
                  <SummaryTable data={row} columns={columns} />
                  <section className="total-duty-dates">
                    <h3>Extra duty dates</h3>
                    {row.extraDutyDates?.length ? (
                      <div>
                        {[...row.extraDutyDates]
                          .filter(Boolean)
                          .sort()
                          .map((date, index) => (
                            <span key={`${date}-${index}`}>
                              {dateLabel(date)}
                            </span>
                          ))}
                      </div>
                    ) : (
                      <p>No extra duty dates found.</p>
                    )}
                  </section>
                </>
              )}
            </>
          )}
        </Dialog.Panel>
      </div>
    </Dialog>
  );
}
