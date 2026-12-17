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

const LoanPaymentDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  const lnPayDetails = `( ${details?.employee?.emp_id} ) ${details?.employee?.first_name} ${details?.employee?.last_name} `;

  return (
    <div className="text-left">
      <KeyValuePair value={lnPayDetails} name="Employee" />
      <KeyValuePair value={details?.amount} name="Amount" />
      <KeyValuePair value={details?.loan?.loanType} name="Loan" />
      <KeyValuePair
        value={dayjs(details?.date).format("MMMM D, YYYY")}
        name="Loan Payment Date"
      />
      <KeyValuePair value={details?.paymentMethod} name="Payment Method" />
      <KeyValuePair value={details?.status} name="Status" />
    </div>
  );
};

export default LoanPaymentDetails;
