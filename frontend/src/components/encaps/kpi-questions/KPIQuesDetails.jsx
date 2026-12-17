import React from "react";
import { KeyValuePair } from "../bazardeposits/BazarDepositDetails";
import Loading from "@/components/Loading";

const KPIQuesDetails = ({ details }) => {
  if (!details) {
    return <Loading />;
  }

  return (
    <div className="text-left">
      <KeyValuePair value={details?.departmentId?.name} name="Department" />
      <KeyValuePair value={details?.question} name="Question" />
      <KeyValuePair
        value={!!Number(details?.forOfficer) ? "Yes" : "No"}
        name="For Officer"
      />
      <KeyValuePair
        value={!!Number(details?.forWorker) ? "Yes" : "No"}
        name="For Worker"
      />

      <KeyValuePair
        value={!!Number(details?.forSupervisor) ? "Yes" : "No"}
        name="For Supervisor"
      />
      <KeyValuePair
        value={!!Number(details?.performanceForWorker) ? "Yes" : "No"}
        name="Performance For Officer"
      />
      <KeyValuePair
        value={!!Number(details?.performanceForOfficer) ? "Yes" : "No"}
        name="Performance For Worker"
      />
      <KeyValuePair
        value={!!Number(details?.performanceForSupervisor) ? "Yes" : "No"}
        name="Performance For Supervisor"
      />
      <KeyValuePair value={details?.kpiOrPerformanceQue} name="Type" />

      <KeyValuePair value={details?.perQueMark} name="Per Que Mark" />
    </div>
  );
};

export default KPIQuesDetails;
