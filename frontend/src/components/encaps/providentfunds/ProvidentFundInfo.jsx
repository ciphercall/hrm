import Loading from "@/components/Loading";
import NameValue from "@/components/ui/NameValue";
import React from "react";

const ProvidentFundInfo = ({ data, loading }) => {
  function sum(data) {
    return (
      Number(data?.pfAmountTotal) +
      Number(data?.pfInterestTotal) +
      Number(data?.openingBalance) +
      Number(data?.openingBalanceInterest)
    );
  }

  if (!data) return null;
  if (loading) return <Loading />;

  return (
    <div className="grid grid-cols-6">
      <NameValue name="Employee" value={data?.employeeId} />
      <NameValue name="Opening Balance" value={data?.openingBalance} />
      <NameValue
        name="Opening Balance Interest"
        value={data?.openingBalanceInterest}
      />
      <NameValue name="Total Provident Fund" value={data?.pfAmountTotal} />
      <NameValue name="Total Interest" value={data?.pfInterestTotal} />
      <NameValue name="Total Balance" value={sum(data)} />
    </div>
  );
};

export default ProvidentFundInfo;
