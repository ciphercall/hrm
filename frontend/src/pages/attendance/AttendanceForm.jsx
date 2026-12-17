import { Link, useParams } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import { attendanceFormContent as content } from "./AttendanceForm/config/attendanceFormContent";
import useAttendanceEntry from "./AttendanceForm/hooks/useAttendanceEntry";
import AttendanceEntryBanners from "./AttendanceForm/components/AttendanceEntryBanners";
import AttendanceEntryContext from "./AttendanceForm/components/AttendanceEntryContext";
import AttendanceEntryDialogs from "./AttendanceForm/components/AttendanceEntryDialogs";
import AttendanceEntryFooter from "./AttendanceForm/components/AttendanceEntryFooter";
import AttendanceEntryLoading from "./AttendanceForm/components/AttendanceEntryLoading";
import AttendanceEntryTable from "./AttendanceForm/components/AttendanceEntryTable";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./css/Attendance.css";

/** Attendance entry page-এর header, context panel, alerts ও table একত্র করে। */
export function AttendanceFormContent({ id }) {
  const attendance = useAttendanceEntry(id);

  return (
    <div className="employee-form-page attendance-write">
      <header className="attendance-write-head">
        <div>
          <span className="attendance-write-eyebrow">
            {attendance.edit ? content.editEyebrow : content.addEyebrow}
          </span>
          <h1>{attendance.edit ? content.editTitle : content.addTitle}</h1>
          <p>
            {attendance.edit ? content.editDescription : content.addDescription}
          </p>
        </div>
        <Link className="employee-button back-arrow-button" to="/attendance">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          {content.back}
        </Link>
      </header>

      <AttendanceEntryContext
        edit={attendance.edit}
        canBypass={attendance.canBypass}
        bypass={attendance.bypass}
        context={attendance.context}
        sectorOptions={attendance.sectorOptions}
        shiftOptions={attendance.shiftOptions}
        loading={attendance.loading}
        dateLoading={attendance.dateLoading}
        dateError={attendance.dateError}
        dateNote={attendance.dateNote}
        dateTooOld={attendance.dateTooOld}
        onChange={attendance.changeContext}
        onLoad={attendance.load}
        onBypass={(value) => {
          attendance.setBypass(value);
          attendance.resetLoaded();
        }}
        onRetryDate={attendance.retryDate}
      />

      <AttendanceEntryBanners
        error={attendance.error}
        choiceError={attendance.choiceError}
        onRetryChoices={attendance.retryChoices}
        readOnly={attendance.readOnly}
        batch={attendance.batch}
        loadedKey={attendance.loadedKey}
        zkState={attendance.zkState}
        edit={attendance.edit}
        onRetryZk={attendance.refreshFromZkTeco}
      />

      {attendance.reading ? (
        <AttendanceEntryLoading />
      ) : (
        <>
          <AttendanceEntryTable
            rows={attendance.rows}
            choices={attendance.choices}
            loading={attendance.loading}
            saving={attendance.saving}
            readOnly={attendance.readOnly}
            totals={attendance.totals}
            hasRows={attendance.hasRows}
            punches={attendance.zkState.punches}
            onChangeRow={attendance.changeRow}
            onApplyAll={attendance.applyAll}
            onOpenRefresh={() => attendance.setRefreshOpen(true)}
          />
          <AttendanceEntryFooter
            hasRows={attendance.hasRows}
            rows={attendance.rows}
            batch={attendance.batch}
            saving={attendance.saving}
            reading={attendance.reading}
            loading={attendance.loading}
            ready={attendance.ready}
            onConfirm={() => attendance.setConfirmOpen(true)}
          />
        </>
      )}

      <AttendanceEntryDialogs
        confirmOpen={attendance.confirmOpen}
        refreshOpen={attendance.refreshOpen}
        saving={attendance.saving}
        batch={attendance.batch}
        rows={attendance.rows}
        sectorOptions={attendance.sectorOptions}
        shiftOptions={attendance.shiftOptions}
        context={attendance.context}
        totals={attendance.totals}
        onSetConfirmOpen={attendance.setConfirmOpen}
        onSetRefreshOpen={attendance.setRefreshOpen}
        onSave={attendance.save}
        onRefresh={() => {
          attendance.setRefreshOpen(false);
          attendance.refreshFromZkTeco();
        }}
      />
    </div>
  );
}

/** URL-এর id অনুযায়ী add/edit mode-এর form instance তৈরি করে। */
export default function AttendanceForm() {
  const { id } = useParams();
  return <AttendanceFormContent key={id || "create"} id={id} />;
}
