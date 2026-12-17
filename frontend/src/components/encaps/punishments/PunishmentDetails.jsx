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

const PunishmentDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  const punDetails = `( ${details?.employee?.emp_id} ) ${details?.employee?.first_name} ${details?.employee?.last_name} `;

  return (
    <div className="text-left">
      <KeyValuePair value={punDetails} name="Employee" />
      <KeyValuePair
        value={dayjs(details?.date).format("MMMM D, YYYY")}
        name="Date"
      />
      <KeyValuePair value={details?.punishmentType} name="Punishment Type" />
      <KeyValuePair
        value={details?.punishmentAmount}
        name="Punishment Amount"
      />
      <KeyValuePair value={details?.offense} name="Offense" />
      <KeyValuePair value={details?.crBy} name="Created By" />
      <KeyValuePair value={details?.appBy} name="Approved By" />
      <KeyValuePair value={details?.status} name="Status" />
    </div>
  );
};

export default PunishmentDetails;
