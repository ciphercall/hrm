import "@/components/ui/FormSurface.css";
import React, { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import "./CircularForm.css";
import CircularFormFields from "./components/CircularFormFields";
import { toast } from "react-toastify";

// Services
import { Link, useNavigate } from "react-router-dom";
import Alert from "@/components/ui/Alert";
import CircularService from "@/services/CircularService";
import DepartmentService from "@/services/DepartmentService";
import DesignationService from "@/services/DesignationService";
import EmployeeService from "@/services/EmployeeService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const CircularForm = ({ id }) => {
  const isEdit = Boolean(id);
  const [readLoading, setReadLoading] = useState(isEdit);
  const [readError, setReadError] = useState("");
  const [retry, setRetry] = useState(0);
  // Supplementary states
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  // UX state, for alerts and others
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // Form States
  const [cName, setCName] = useState("");
  const [campaignType, setCampaignType] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [designationId, setDesignationId] = useState("");
  const [education, setEducation] = useState("");
  const [qualification, setQualification] = useState("");
  const [age, setAge] = useState("");
  const [jobType, setJobType] = useState("");
  const [experience, setExperience] = useState("");
  const [salaryRange, setSalaryRange] = useState("");
  const [vacancy, setVacancy] = useState("");
  const [postDate, setPostDate] = useState("");
  const [lastDate, setLastDate] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("");

  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading || readLoading || readError) return;

    setLoading(true);
    try {
      setError("");
      setValMsgs({});

      const payload = new FormData();
      if (isEdit) payload.append("_method", "PATCH");
      payload.append("cName", cName);
      payload.append("campaignType", campaignType);
      payload.append("departmentId", departmentId);
      payload.append("designationId", designationId);
      payload.append("circularAssignBy", employee?.value);
      payload.append("education", education);
      payload.append("qualification", qualification);
      payload.append("age", age);
      payload.append("jobType", jobType);
      payload.append("experience", experience);
      payload.append("salaryRange", salaryRange);
      payload.append("vacancy", vacancy);
      payload.append("postDate", postDate);
      payload.append("lastDate", lastDate);
      payload.append("crBy", "crBy");
      payload.append("description", description);
      payload.append("status", status);

      const service = new CircularService();
      if (isEdit) await service.update(id, payload);
      else await service.create(payload);

      const msg = isEdit ? "Circular updated successfully" : "Circular added!";
      toast.success(msg);
      navigate("/circulars");
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const [depData, degData, empData] = await Promise.all([
        new DepartmentService().getAll(),
        new DesignationService().getAll(),
        new EmployeeService().getEmpFoundList(),
      ]);

      const emps = empData?.map((emp) => ({
        label: `${emp?.first_name} ${emp?.last_name} (${emp?.emp_id})`,
        value: emp?.id,
      }));

      const deps = depData?.map((dep) => ({
        label: dep?.name,
        value: dep?.id,
      }));
      const degs = degData?.map((deg) => ({
        label: deg?.name,
        value: deg?.id,
        departmentId: deg?.department?.id,
      }));

      setEmployees(emps);
      setDepartments(deps);
      setDesignations(degs);
    } catch (err) {
      console.log(err);
    }
  }
  useEffect(() => {
    getSupplements();
  }, []);
  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    setReadLoading(true);
    setReadError("");
    new CircularService()
      .getOne(id)
      .then((details) => {
        if (!active) return;
        if (!details) throw new Error("Circular not found");
        setCName(details.cName ?? "");
        setCampaignType(details.campaignType ?? "");
        setDepartmentId(details.department?.id ?? "");
        setDesignationId(details.designation?.id ?? "");
        setEmployee(
          details.employee
            ? {
                value: details.employee.id,
                label: `${details.employee.first_name ?? ""} ${details.employee.last_name ?? ""} (${details.employee.emp_id ?? ""})`,
              }
            : null
        );
        setEducation(details.education ?? "");
        setQualification(details.qualification ?? "");
        setAge(details.age ?? "");
        setJobType(details.jobType ?? "");
        setExperience(details.experience ?? "");
        setSalaryRange(details.salaryRange ?? "");
        setVacancy(details.vacancy ?? "");
        setPostDate(String(details.postDate ?? "").slice(0, 10));
        setLastDate(String(details.lastDate ?? "").slice(0, 10));
        setDescription(details.description ?? "");
        setStatus(details.status ?? "");
      })
      .catch(() => {
        if (active)
          setReadError("Unable to load this circular. Please try again.");
      })
      .finally(() => {
        if (active) setReadLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit, retry]);

  return (
    <div className="circular-create">
      <header className="circular-create-heading">
        <div>
          <span className="circular-create-eyebrow">RECRUITMENT</span>
          <h1>{isEdit ? "Edit Circular" : "Create Circular"}</h1>
          <p>
            {isEdit
              ? "Update your recruitment campaign, requirements and team details."
              : "Set up a recruitment campaign and find the right people for your team."}
          </p>
        </div>
        <Link to="/circulars" className="circular-create-back">
          <Icon icon="heroicons:arrow-left" />
          Back to circulars
        </Link>
      </header>
        <section
          className="circular-create-panel circular-create-flat"
          aria-labelledby="circular-step-title"
        >
          <header className="circular-create-panel-heading">
            <div>
              <h2 id="circular-step-title">Circular details</h2>
              <p>Set campaign dates, candidate requirements and team details.</p>
            </div>
          </header>
          {readError && (
            <div role="alert" className="circular-create-errors">
              <p>{readError}</p>
              <button
                type="button"
                className="circular-create-previous"
                onClick={() => setRetry((value) => value + 1)}
              >
                Try again
              </button>
            </div>
          )}
          {error && (
            <div role="alert" className="circular-create-errors">
              <Alert
                className="alert-danger light"
                icon="heroicons:exclamation-circle"
                label={error}
              />
              {Object.entries(valMsgs || {}).map(([field, messages]) => (
                <p key={field}>
                  {Array.isArray(messages)
                    ? messages.join(" ")
                    : String(messages)}
                </p>
              ))}
            </div>
          )}
          <div className="conten-box">
            {readLoading && (
              <div
                className="circular-create-fields"
                role="status"
                aria-label="Loading circular"
              >
                {Array.from({ length: 6 }, (_, index) => (
                  <div
                    key={index}
                    className="circular-create-skeleton"
                    aria-hidden="true"
                  />
                ))}
                <span className="sr-only">Loading circular details…</span>
              </div>
            )}
            <form onSubmit={handleSubmit} hidden={readLoading}>
              <fieldset disabled={loading || readLoading || Boolean(readError)}>
                <CircularFormFields
                  cName={cName}
                  setCName={setCName}
                  campaignType={campaignType}
                  setCampaignType={setCampaignType}
                  vacancy={vacancy}
                  setVacancy={setVacancy}
                  postDate={postDate}
                  setPostDate={setPostDate}
                  lastDate={lastDate}
                  setLastDate={setLastDate}
                  jobType={jobType}
                  setJobType={setJobType}
                  age={age}
                  setAge={setAge}
                  education={education}
                  setEducation={setEducation}
                  qualification={qualification}
                  setQualification={setQualification}
                  experience={experience}
                  setExperience={setExperience}
                  salaryRange={salaryRange}
                  setSalaryRange={setSalaryRange}
                  employees={employees}
                  employee={employee}
                  setEmployee={setEmployee}
                  departments={departments}
                  departmentId={departmentId}
                  setDepartmentId={setDepartmentId}
                  designations={designations}
                  designationId={designationId}
                  setDesignationId={setDesignationId}
                  description={description}
                  setDescription={setDescription}
                />
                <footer className="circular-create-footer">
                  <p>
                    <span>*</span> Required fields
                  </p>
                  <div className="circular-create-footer-buttons">
                    <Button
                      text={isEdit ? "Save Changes" : "Create Circular"}
                      icon="heroicons:check"
                      iconPosition="right"
                      isLoading={loading}
                      disabled={loading}
                      className="circular-create-submit"
                      type="submit"
                    />
                  </div>
                </footer>
              </fieldset>
            </form>
          </div>
        </section>
    </div>
  );
};

export default CircularForm;
