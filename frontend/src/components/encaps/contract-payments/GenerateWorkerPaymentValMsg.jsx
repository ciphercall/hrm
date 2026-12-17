import dayjs from "dayjs";
import React from "react";

const GenerateWorkerPaymentValMsg = ({ msgObject }) => {
  return (
    <div className="text-danger-500 font-bold border-2 border-danger-500 p-2 rounded-md">
      Payment already exists for {msgObject?.sectorName}, from{" "}
      {dayjs(msgObject?.dateFrom).format("MMMM D, YYYY")} to{" "}
      {dayjs(msgObject?.dateTo).format("MMMM D, YYYY")}, for worker type:{" "}
      {msgObject?.workerType}
    </div>
  );
};

export default GenerateWorkerPaymentValMsg;
