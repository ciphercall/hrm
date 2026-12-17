import React from "react";
import dayjs from "dayjs";

export const KeyValuePair = ({ name, value }) => {
  return (
    <div className="grid grid-cols-2 px-4 py-2">
      <div className="font-bold">{name}</div>
      <div className="">{value}</div>
    </div>
  );
};

const IncrementDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  const IncDetails = `( ${details?.employee?.emp_id} ) ${details?.employee?.first_name} ${details?.employee?.last_name} `;

  return (
    <div className="text-left">
      <KeyValuePair value={IncDetails} name="Employee" />
      <KeyValuePair value={details?.currDeg} name="Current Designation" />
      <KeyValuePair value={details?.designation?.name} name="New Designation" />
      <KeyValuePair value={details?.company?.nameEn} name="Company" />
      <KeyValuePair value={details?.sector?.name} name="Sector" />
      <KeyValuePair value={details?.incTitle} name="Increment Title" />
      <KeyValuePair
        value={dayjs(details?.incDate).format("MMMM D, YYYY")}
        name="Increment Date"
      />
      <KeyValuePair value={details?.incNote} name="Increment Note" />
      <KeyValuePair value={details?.currSalary} name="Current Salary" />
      <KeyValuePair value={details?.serviceBill} name="Service Amount" />
      <KeyValuePair
        value={dayjs(details?.jDate).format("MMMM D, YYYY")}
        name="Joining Date"
      />
      <KeyValuePair value={details?.incAmount} name="Increment Amount" />
      <KeyValuePair value={details?.totalSalary} name="Total Salary" />
      <KeyValuePair value={details?.crBy} name="Created By" />
      <KeyValuePair value={details?.appBy} name="Approved By" />
      <KeyValuePair value={details?.status} name="Status" />
    </div>
  );
};

export default IncrementDetails;
