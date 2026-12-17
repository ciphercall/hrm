import { useEffect, useState } from "react";
import dayjs from "dayjs";

import Loading from "@/components/Loading";
import KeyValuePair from "@/components/ui/KeyValuePair";

const WorkerDetails = ({ details }) => {
  if (!details) {
    return <Loading />;
  }

  return (
    <div className="text-left">
      <KeyValuePair name={"Name"} value={details?.name} />
      <KeyValuePair name={"Mobile No."} value={details?.mobile} />
      <KeyValuePair name={"Address"} value={details?.address} />
      <KeyValuePair name={"Worker Type"} value={details?.workerType} />
      <KeyValuePair name={"Payment Cycle"} value={details?.paymentCycle} />
      <KeyValuePair name={"Payment Amount"} value={details?.paymentAmount} />
      <KeyValuePair name={"Joinig Date"} value={details?.joinDate} />
      <KeyValuePair name={"Note"} value={details?.note} />
      <KeyValuePair name={"Referred By"} value={details?.referBy} />
      <KeyValuePair name={"Created By"} value={details?.crBy} />
      <KeyValuePair name={"Approved By"} value={details?.appBy} />
      <KeyValuePair name={"Status"} value={details?.status} />
    </div>
  );
};

export default WorkerDetails;
