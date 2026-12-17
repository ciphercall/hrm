import NameValue from "./NameValue";

function employee(emp) {
  return `${emp?.first_name} ${emp?.last_name} (${emp?.emp_id})`;
}

const FacilityData = ({ data }) => {
  return (
    <div>
      <h1 className="text-xl my-4 px-4">Facility Details</h1>

      <div
        className="grid grid-cols-6 px-4 border border-gray-300"
        style={{ fontSize: "smaller" }}
      >
        {/* <NameValue name='Facility ID' value={data?.facilityDetails?.id} /> */}
        <NameValue
          name="Employee"
          value={employee(data?.facilityDetails?.employee)}
        />
        <NameValue name="Company" value={data?.facilityDetails?.companyName} />
        <NameValue name="Sector" value={data?.facilityDetails?.sectorName} />
        <NameValue
          name="Designation"
          value={data?.facilityDetails?.designationName}
        />
        <NameValue
          name="Department"
          value={data?.facilityDetails?.departmentName}
        />
        <NameValue name="Shift" value={data?.facilityDetails?.shiftName} />

        <NameValue
          name="Employee Type"
          value={data?.facilityDetails?.employeeType}
        />
        <NameValue name="Facility Date" value={data?.facilityDetails?.fDate} />
        <NameValue name="Joining Date" value={data?.facilityDetails?.jDate} />
        <NameValue
          name="Mobile Bill"
          value={data?.facilityDetails?.mobileBill}
        />
        <NameValue
          name="Probation Period"
          value={data?.facilityDetails?.probationPeriod}
        />
        <NameValue name="Gross Salary" value={data?.facilityDetails?.sGross} />
        <NameValue name="House" value={data?.facilityDetails?.houses} />
        <NameValue name="Basic" value={data?.facilityDetails?.basics} />
        <NameValue name="Foods" value={data?.facilityDetails?.foods} />
        <NameValue name="Medical" value={data?.facilityDetails?.medicals} />
        <NameValue name="Mess" value={data?.facilityDetails?.mess} />
        <NameValue name="Quarter" value={data?.facilityDetails?.quarter} />
        <NameValue
          name="Service Bill"
          value={data?.facilityDetails?.serviceBill}
        />
        <NameValue name="Loan" value={data?.facilityDetails?.loanF} />
        <NameValue name="Tax" value={data?.facilityDetails?.tax} />
        <NameValue name="Others" value={data?.facilityDetails?.othersPayable} />
        <NameValue name="Note" value={data?.facilityDetails?.note} />
      </div>
    </div>
  );
};

export default FacilityData;
