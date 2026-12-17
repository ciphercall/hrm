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

const MessDepositDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  const messDetails = `( ${details?.employee?.emp_id} ) ${details?.employee?.first_name} ${details?.employee?.last_name} `;

  return (
    <div className="text-left">
      <KeyValuePair value={details?.department?.name} name="Department" />
      <KeyValuePair value={messDetails} name="Employee" />
      <KeyValuePair value={details?.sector?.name} name="Sector" />
      <KeyValuePair value={details?.tType} name="Transaction Type" />
      <KeyValuePair value={details?.dAmount} name="Deposit Amount" />
      <KeyValuePair
        value={dayjs(details?.tDate).format("MMMM D, YYYY")}
        name="Transaction Date"
      />
      <KeyValuePair value={details?.crBy} name="Created By" />
      <KeyValuePair value={details?.appBy} name="Approved By" />
      <KeyValuePair value={details?.note} name="Note" />
      <KeyValuePair value={details?.status} name="Status" />
    </div>
  );
};

export default MessDepositDetails;
