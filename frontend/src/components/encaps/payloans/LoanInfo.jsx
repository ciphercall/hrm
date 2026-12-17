import Loading from "@/components/Loading";
import NameValue from "@/components/ui/NameValue";
import { useEffect, useState } from "react";

const LoanInfo = ({ loan, payment, loading }) => {
  if (loading) return <Loading />;
  if (!loan) return null;

  function calcDue() {
    return loan?.amount - Number(payment?.amountPaidSoFar || 0);
  }

  console.log({ payment });

  return (
    <div className="p-4 border border-blue-500 rounded-md">
      <h1 className="text-xl">Loan Info</h1>

      <div className="grid grid-cols-6">
        <NameValue name="Amount" value={loan?.amount} />
        <NameValue name="Installment Amount" value={loan?.installmentAmount} />
        <NameValue name="Loan Type" value={loan?.loanType} />
        <NameValue name="Installment Type" value={loan?.installmentType} />
        <NameValue name="Total Amount Paid" value={payment?.amountPaidSoFar} />
        <NameValue name="Due Payment" value={calcDue()} />
      </div>
    </div>
  );
};

export default LoanInfo;
