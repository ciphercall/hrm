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

const LoanDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  const lonDetails = `( ${details?.employee?.emp_id} ) ${details?.employee?.first_name} ${details?.employee?.last_name} `;

  return (
    <div className="text-left">
      <KeyValuePair value={lonDetails} name="Employee" />
      <KeyValuePair
        value={dayjs(details?.loanAddDate).format("MMMM D, YYYY")}
        name="Loan Add Date"
      />
      <KeyValuePair
        value={dayjs(details?.loanApproveDate).format("MMMM D, YYYY")}
        name="Loan Approve Date"
      />
      <KeyValuePair
        value={dayjs(details?.deadlineDate).format("MMMM D, YYYY")}
        name="Loan Deadline"
      />
      <KeyValuePair value={details?.loanType} name="LoanType" />
      <KeyValuePair value={details?.amount} name="Amount" />
      <KeyValuePair
        value={details?.interestPercentage}
        name="Interest Percentage"
      />
      <KeyValuePair
        value={details?.installmentPeriod}
        name="Installment Period"
      />
      <KeyValuePair
        value={details?.installmentAmount}
        name="Installment Amount"
      />
      <KeyValuePair value={details?.installmentType} name="Installment Type" />
      <KeyValuePair value={details?.crBy} name="Created By" />
      <KeyValuePair value={details?.appBy} name="Approved By" />
      <KeyValuePair value={details?.note} name="Note" />
      <KeyValuePair value={details?.status} name="Status" />
    </div>
  );
};

export default LoanDetails;
