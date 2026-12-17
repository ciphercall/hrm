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

const ProvidentFundDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }
  const pfDetails = `( ${details?.employee?.emp_id} ) ${details?.employee?.first_name} ${details?.employee?.last_name} `;

  return (
    <div className="text-left">
      <KeyValuePair value={pfDetails} name="Employee" />
      <KeyValuePair
        value={dayjs(details?.month).format("YYYY MMMM")}
        name="Month"
      />
      {/* <KeyValuePair value={details?.month} name="Month" /> */}
      <KeyValuePair value={details?.openingBalance} name="Opening Balance" />
      <KeyValuePair
        value={details?.openingBalanceInterest}
        name="Opening Balance Interest"
      />
      <KeyValuePair
        value={dayjs(details?.addDate).format("MMMM D, YYYY")}
        name="Added Date"
      />
      <KeyValuePair
        value={dayjs(details?.wdrDate).format("MMMM D, YYYY")}
        name="Withdrawn Date"
      />
      <KeyValuePair
        value={details?.monthlyPfAmount}
        name="Monthly ProvidentFund Amount"
      />
      <KeyValuePair
        value={details?.monthlyPfInetrest}
        name="Monthly ProvidentFund Interest"
      />
      <KeyValuePair value={details?.pfAmountTotal} name="Total Base Amount" />
      <KeyValuePair
        value={details?.pfInterestTotal}
        name="Total Interest Amount"
      />
      <KeyValuePair value={details?.closingBalance} name="Closing Balance" />
      <KeyValuePair
        value={details?.closingBalanceProfit}
        name="Closing Balance Profit"
      />
      <KeyValuePair
        value={details?.closingBalanceWithProfit}
        name="Closing Balance With Profit"
      />
      <KeyValuePair value={details?.crBy?.name} name="Created By" />
      <KeyValuePair value={details?.appBy} name="Approved By" />
      <KeyValuePair value={details?.status} name="Status" />
    </div>
  );
};

export default ProvidentFundDetails;
