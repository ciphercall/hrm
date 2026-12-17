import React from "react";
import KeyValuePair from "@/components/ui/KeyValuePair";
import Loading from "@/components/Loading";

const KPIAsmntDetails = ({ details }) => {
  if (!details) {
    return <Loading />;
  }

  return (
    <div className="text-left">
      <KeyValuePair value={details?.name} name="name" />
      <KeyValuePair value={details?.assessmentFor} name="Assessment For" />
      <KeyValuePair value={details?.weeklyOrMonthly} name="Weekly/Monthly" />
      <KeyValuePair value={details?.sector?.name} name="Sector" />
      <KeyValuePair value={details?.department?.name} name="Department" />
      <KeyValuePair value={details?.month} name="Month" />
      <KeyValuePair value={details?.totalMark} name="Total Mark" />
    </div>
  );
};

export default KPIAsmntDetails;
