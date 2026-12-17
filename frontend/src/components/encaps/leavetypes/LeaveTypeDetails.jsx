import React from "react";

export const KeyValuePair = ({ name, value }) => {
  return (
    <div className="grid grid-cols-2 px-4 py-2">
      <div className="font-bold">{name}</div>
      <div className="">{value}</div>
    </div>
  );
};

const LeaveTypeDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }
  return (
    <div className="text-left">
      <KeyValuePair value={details?.company?.nameEn} name="Company" />
      <KeyValuePair value={details?.lName} name="Leave Name" />
      <KeyValuePair value={details?.code} name="Code" />
      <KeyValuePair value={details?.days} name="Days" />
      <KeyValuePair
        value={!!parseInt(details?.isPaid) ? "Paid" : "Not Paid"}
        name="Is Paid"
      />
      <KeyValuePair
        value={details?.resetYearly ? "Yes" : "No"}
        name="Reset Yearly"
      />
      <KeyValuePair
        value={details?.allowNegative ? "Yes" : "No"}
        name="Allow Negative"
      />
      <KeyValuePair value={details?.description} name="Description" />
      <KeyValuePair value={details?.status} name="Status" />
    </div>
  );
};

export default LeaveTypeDetails;
