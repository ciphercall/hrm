import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Select2 from "react-select";

// Campaign, qualification এবং team-এর সব input একই form-এ দেখায়।
// Department বদলালে আগের designation মুছে যায়, তাই option সম্পর্ক ঠিক থাকে।
const CircularFormFields = ({
  cName,
  setCName,
  campaignType,
  setCampaignType,
  vacancy,
  setVacancy,
  postDate,
  setPostDate,
  lastDate,
  setLastDate,
  jobType,
  setJobType,
  age,
  setAge,
  education,
  setEducation,
  qualification,
  setQualification,
  experience,
  setExperience,
  salaryRange,
  setSalaryRange,
  employees,
  employee,
  setEmployee,
  departments,
  departmentId,
  setDepartmentId,
  designations,
  designationId,
  setDesignationId,
  description,
  setDescription,
}) => (
  <>
    {(
      <div>
        <div className="circular-create-fields">
          <Textinput
            id="circular-circular-name"
            label="Circular Name"
            placeholder="Enter Circular Name"
            type="text"
            value={cName}
            onChange={(e) => setCName(e.target.value)}
            required
          />
          <Select
            id="circular-campaign-type"
            label="Campaign Type"
            placeholder=" Select Campaign Type"
            options={[
              {
                label: "WebSite",
                value: "WebSite",
              },
              {
                label: "BDJobs",
                value: "BDJobs",
              },
              {
                label: "NewsPaper",
                value: "NewsPaper",
              },
              {
                label: "LinkedIn",
                value: "LinkedIn",
              },
              {
                label: "Reference",
                value: "Reference",
              },
            ]}
            value={campaignType}
            onChange={(e) => setCampaignType(e.target.value)}
            required
          />
          <Textinput
            id="circular-vacancy"
            label="Vacancy"
            placeholder="Enter Vacancy"
            type="text"
            value={vacancy}
            onChange={(e) => setVacancy(e.target.value)}
            required
          />
          <Textinput
            id="circular-post-date"
            label="Post Date"
            placeholder="Post Date"
            type="date"
            value={postDate}
            onChange={(e) => setPostDate(e.target.value)}
            required
          />
          <Textinput
            id="circular-last-date"
            label="Last Date"
            placeholder="Last Date"
            type="date"
            value={lastDate}
            onChange={(e) => setLastDate(e.target.value)}
            required
          />
          <Select
            id="circular-job-type"
            label={"Job Type"}
            placeholder="Select Job Type"
            value={jobType}
            onChange={(e) => setJobType(e.target.value)}
            options={[
              { label: "Full Time", value: "Full Time" },
              { label: "Part Time", value: "Part Time" },
              { label: "Contractual", value: "Contractual" },
              { label: "Hourly Rate", value: "Hourly Rate" },
            ]}
            required
          />
        </div>
      </div>
    )}
    {(
      <div>
        <div className="circular-create-fields">
          <Textinput
            id="circular-age-range"
            label="Age Range"
            placeholder="Enter Age Range"
            type="text"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            required
          />
          <Textinput
            id="circular-education"
            label="Education"
            placeholder="Enter Education"
            type="text"
            value={education}
            onChange={(e) => setEducation(e.target.value)}
            required
          />
          <Textinput
            id="circular-qualification"
            label="Qualification"
            placeholder="Enter Qualification"
            type="text"
            value={qualification}
            onChange={(e) => setQualification(e.target.value)}
            required
          />
          <Textinput
            id="circular-experience"
            label="Experience"
            placeholder="Enter Experience Year"
            type="text"
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            required
          />
          <Textinput
            id="circular-salary-range"
            label="Salary Range"
            placeholder="Enter Salary Range"
            type="text"
            value={salaryRange}
            onChange={(e) => setSalaryRange(e.target.value)}
            required
          />
          <div className="">
            <label className="form-label" htmlFor="circular-assigned-by">
              Assigned By
            </label>
            <Select2
              inputId="circular-assigned-by"
              className="react-select"
              classNamePrefix="select"
              options={employees}
              value={employee}
              onChange={setEmployee}
            />
          </div>
        </div>
      </div>
    )}
    {(
      <div>
        <div>
          <div className="circular-create-fields">
            <Select
              id="circular-department"
              label={"Department"}
              placeholder="Select Department"
              options={departments}
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setDesignationId("");
              }}
            />
            <Select
              id="circular-designation"
              label={"Designation"}
              placeholder="Select Designation"
              disabled={!departmentId}
              value={designationId}
              onChange={(e) => setDesignationId(e.target.value)}
              options={designations?.filter(
                (deg) => deg?.departmentId === parseInt(departmentId)
              )}
            />
            <div className="circular-create-description">
              <Textarea
                id="circular-description"
                label="Description"
                placeholder="Description Details here"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>
    )}
  </>
);

export default CircularFormFields;
