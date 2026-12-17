import React from "react";

export const KeyValuePair = ({ name, value }) => {
  return (
    <div className="grid grid-cols-2 px-4 py-2">
      <div className="font-bold">{name}</div>
      <div className="">{value}</div>
    </div>
  );
};

const BankListDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }
  const blDetails = `( ${details?.employee?.emp_id} ) ${details?.employee?.first_name} ${details?.employee?.last_name} `;

  return (
    <div className="text-left">
      <KeyValuePair value={blDetails} name="Employee" />
      <KeyValuePair value={details?.bankName} name="Bank Name" />
      <KeyValuePair value={details?.bankBranch} name="Bank Branch" />
      <KeyValuePair value={details?.accountHolder} name="Account Holder" />
      <KeyValuePair value={details?.accountNo} name="Account No" />
      <KeyValuePair value={details?.routingNo} name="Routing No" />
      <KeyValuePair value={details?.crBy} name="Created By" />
      <KeyValuePair value={details?.note} name="Note" />
      <KeyValuePair value={details?.status} name="Status" />
    </div>
  );
};

export default BankListDetails;
