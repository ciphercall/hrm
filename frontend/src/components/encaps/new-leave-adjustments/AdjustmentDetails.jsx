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

const AdjustmentDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  const AdjDetails = `( ${details?.employee?.emp_id} ) ${details?.employee?.first_name} ${details?.employee?.last_name} `;
  const lvtDetails = `( ${details?.newLeaveType?.code} ) ${details?.newLeaveType?.leaveName}  `;

  return (
    <div className="text-left">
      <KeyValuePair value={AdjDetails} name="Employee" />
      <KeyValuePair value={details?.designation?.name} name="Leave Year" />
      <KeyValuePair value={lvtDetails} name="Leave Type" />
      <KeyValuePair value={details?.adjustmentDays} name="Adjustment Days" />
      <KeyValuePair value={details?.reason} name="Reason" />
      <KeyValuePair value={details?.adjustedBy} name="Adjusted By" />
      <KeyValuePair value={details?.crBy} name="Created By" />
      <KeyValuePair value={details?.appBy} name="Approved By" />
      <KeyValuePair value={details?.status} name="Status" />
      {/* <KeyValuePair
        value={dayjs(details?.created_at).format('MMMM D, YYYY')}
        name='Date'
      /> */}
    </div>
  );
};

export default AdjustmentDetails;
