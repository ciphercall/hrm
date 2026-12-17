import { Link, useParams } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import useLeaveForm from "./hooks/useLeaveForm";
import LeaveScheduleFields from "./components/LeaveScheduleFields";
import LeaveReasonFields from "./components/LeaveReasonFields";
import LeaveFormFooter from "./components/LeaveFormFooter";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Leave.css";

// Route ID থাকলে edit mode-এ load করে, না থাকলে নতুন leave form খোলে।
export default function LeaveForm() {
  const { id } = useParams();
  return <LeaveFormContent key={id || "new"} id={id} />;
}

// Hook-এর state/actions দিয়ে leave wizard layout render করে।
function LeaveFormContent({ id }) {
  const model = useLeaveForm(id);
  const {
    edit,
    form,
    original,
    loading,
    saving,
    error,
    setRetry,
    loaded,
    can,
    change,
    submit,
    employeeOptions,
    typeOptions,
    employee,
  } = model;
  return (
    <div className="employee-form-page">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "EDIT LEAVE" : "ADD LEAVE"}</h1>
          <p>Choose the employee and dates, then review the request.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/leaves">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <section className="leave-form-content">
        {error && (
          <div className="employee-error" role="alert">
            {error}
            {!loaded && (
              <button onClick={() => setRetry((count) => count + 1)}>
                Retry
              </button>
            )}
          </div>
        )}
        {loading ? (
          <div className="employee-form-skeleton" role="status">
            Loading leave form…
            {Array.from({ length: 5 }, (_, index) => (
              <span key={index} />
            ))}
          </div>
        ) : (
          <form onSubmit={submit}>
            <fieldset disabled={saving || !loaded}>
              <div className="employee-form-fields leave-form-fields">
                <h2>Employee &amp; schedule</h2>
                <LeaveScheduleFields
                  form={form}
                  change={change}
                  employeeOptions={employeeOptions}
                  typeOptions={typeOptions}
                  employee={employee}
                  saving={saving}
                />
                <h2>Reason &amp; documents</h2>
                <LeaveReasonFields
                  form={form}
                  change={change}
                  original={original}
                  edit={edit}
                  canOverride={can(permissions.leave.override)}
                />
              </div>
              <LeaveFormFooter saving={saving} edit={edit} />
            </fieldset>
          </form>
        )}
      </section>
    </div>
  );
}
