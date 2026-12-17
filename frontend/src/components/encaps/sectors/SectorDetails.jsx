import React from "react";
import { KeyValuePair } from "../employees/EmployeeDetails";
import { sectorCodeText } from "../../../utils/sectorDisplay.js";

const SectorDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  function mealProviderName(details) {
    console.log(details);

    if (!details?.providerConsumerRecord) return null;

    const messName = details?.providerConsumerRecord?.provider?.messName;
    const sectorName = details?.providerConsumerRecord?.provider?.name;

    return `${messName} - ${sectorName}`;
  }

  return (
    <div className="text-left">
      <KeyValuePair name={"Name"} value={details?.name} />
      <KeyValuePair name={"Sector Code"} value={sectorCodeText(details)} />
      <KeyValuePair
        value={!!Number(details?.isFarm) ? "Yes" : "No"}
        name="Is Firm"
      />
      <KeyValuePair
        value={!!Number(details?.isMealProvider) ? "Yes" : "No"}
        name="Is Meal Provider"
      />
      <KeyValuePair
        value={!!Number(details?.isSalesPoint) ? "Yes" : "No"}
        name="Sales Point"
      />
      <KeyValuePair name={"Meal Provider"} value={mealProviderName(details)} />
      <KeyValuePair name={"Description"} value={details?.description} />
      <KeyValuePair name={"Status"} value={details?.status} />
    </div>
  );
};

export default SectorDetails;
