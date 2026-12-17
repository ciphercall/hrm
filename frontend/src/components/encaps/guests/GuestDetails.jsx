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

function showSectors(sectors = []) {
  return sectors?.map((sector) => sector?.name)?.join(", ");
}

const GuestDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  return (
    <div className="text-left">
      <KeyValuePair value={details?.guestName} name="Guest Name" />
      <KeyValuePair value={details?.guestPhoneNumber} name="Phone Number" />
      <KeyValuePair value={details?.guestType} name="Guest Type" />
      <KeyValuePair value={details?.guestMeal} name="Guest Meal" />
      <KeyValuePair value={showSectors(details?.sectors)} name="Sectors" />
      <KeyValuePair value={details?.comeFrom} name="Come From" />
      <KeyValuePair
        value={dayjs(details?.comeDate).format("MMMM D, YYYY")}
        name="Come Date"
      />
      <KeyValuePair
        value={dayjs(details?.goDate).format("MMMM D, YYYY")}
        name="Go Date"
      />
      <KeyValuePair value={details?.crBy} name="Created By" />
      <KeyValuePair value={details?.appBy} name="Approved By" />
      <KeyValuePair value={details?.guestDetails} name="Guest Details" />
      <KeyValuePair value={details?.note} name="Note" />
      <KeyValuePair value={details?.status} name="Status" />
    </div>
  );
};

export default GuestDetails;
