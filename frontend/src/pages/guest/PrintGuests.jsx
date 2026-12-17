import React from "react";
import { useSearchParams } from "react-router-dom";
import GuestIndex from "./GuestIndex";
export default function PrintGuests() {
  const [params] = useSearchParams();
  return (
    <GuestIndex
      initialPrint
      initialFilters={{
        guestId: params.get("guestId") || "",
        name: params.get("filterGuestName") || "",
        phone: params.get("filterGuestPhoneNumber") || "",
        from: params.get("filterComeFrom") || "",
        status: params.get("filterStatus") || "",
        start: params.get("start") || "",
        end: params.get("end") || "",
      }}
    />
  );
}
