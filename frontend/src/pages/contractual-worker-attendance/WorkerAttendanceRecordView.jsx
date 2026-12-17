import React from "react";
import dayjs from "dayjs";

const value = (input) => (input == null || input === "" ? "—" : String(input));
const dateLabel = (input) =>
  input && dayjs(input).isValid() ? dayjs(input).format("DD MMM YYYY") : "—";
const totalMeals = (row) =>
  (Number(row.breakfast) || 0) +
  (Number(row.lunch) || 0) +
  (Number(row.dinner) || 0);

export default function WorkerAttendanceRecordView({ record }) {
  const details = Array.isArray(record.details) ? record.details : [];
  return (
    <div className="worker-attendance-record-view">
      <div className="employee-detail-grid worker-attendance-summary-grid">
        <section className="employee-detail-section worker-attendance-summary">
          <h2>Attendance & sector</h2>
          <dl>
            <div>
              <dt>Attendance ID</dt>
              <dd>{value(record.id)}</dd>
            </div>
            <div>
              <dt>Sector</dt>
              <dd>{value(record.sector?.name)}</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd>{dateLabel(record.cwDate)}</dd>
            </div>
            <div>
              <dt>Worker type</dt>
              <dd>{value(record.workerType)}</dd>
            </div>
            <div>
              <dt>Payment status</dt>
              <dd>{value(record.paymentStatus)}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{value(record.status)}</dd>
            </div>
          </dl>
        </section>

        <section className="employee-detail-section worker-attendance-summary">
          <h2>Totals & approval</h2>
          <dl>
            <div>
              <dt>Total present</dt>
              <dd>{value(record.totalPresent)}</dd>
            </div>
            <div>
              <dt>Total meals</dt>
              <dd>{value(record.totalMeals)}</dd>
            </div>
            <div>
              <dt>Created by</dt>
              <dd>{value(record.crBy)}</dd>
            </div>
            <div>
              <dt>Approved by</dt>
              <dd>{value(record.appBy)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="employee-detail-section worker-attendance-rows">
        <h2>
          Worker records <span>{details.length}</span>
        </h2>
        <div className="worker-attendance-detail-scroll">
          <table>
            <colgroup>
              <col className="attendance-worker-col" />
              <col className="attendance-type-col" />
              <col className="attendance-meal-col" />
              <col className="attendance-meal-col" />
              <col className="attendance-meal-col" />
              <col className="attendance-meal-total-col" />
              <col className="attendance-status-col" />
            </colgroup>
            <thead>
              <tr>
                <th>Worker</th>
                <th>Worker type</th>
                <th>Breakfast</th>
                <th>Lunch</th>
                <th>Dinner</th>
                <th>Total meals</th>
                <th>Attendance</th>
              </tr>
            </thead>
            <tbody>
              {details.map((detail, index) => {
                const worker = detail.contractualWorker || {};
                return (
                  <tr key={detail.id ?? worker.id ?? index}>
                    <td>
                      <strong>{value(worker.name)}</strong>
                      <small>
                        {value(worker.conWorkerId)} · {value(worker.mobile)}
                      </small>
                    </td>
                    <td>{value(detail.workerType)}</td>
                    <td>{value(detail.breakfast)}</td>
                    <td>{value(detail.lunch)}</td>
                    <td>{value(detail.dinner)}</td>
                    <td>{totalMeals(detail)}</td>
                    <td>{value(detail.workAttendance)}</td>
                  </tr>
                );
              })}
              {!details.length && (
                <tr>
                  <td colSpan={7} className="worker-attendance-empty">
                    No worker rows found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
