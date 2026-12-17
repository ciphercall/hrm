import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Checkbox from "@/components/ui/Checkbox";
import Select from "@/components/ui/Select";
import GuestService from "@/services/GuestService";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Select2 from "react-select";
import Textarea from "@/components/ui/Textarea";
import SectorService, { sectorLabel } from "@/services/SectorService";
import { sectorLabelOf } from "../../../utils/sectorDisplay.js";

const UpdateGuestModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [sector, setSector] = useState(null);
  const [selectedSectors, setSelectedSectors] = useState([]);
  const [sectors, setSectors] = useState([]);

  // Form state
  const [guestName, setGuestName] = useState("");
  const [guestPhoneNumber, setGuestPhoneNumber] = useState("");
  const [guestType, setGuestType] = useState("");
  const [guestMeal, setGuestMeal] = useState(false);
  const [sectorId, setSectorId] = useState("");
  const [comeFrom, setComeFrom] = useState("");
  const [comeDate, setComeDate] = useState("");
  const [goDate, setGoDate] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [guestDetails, setGuestDetails] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setGuestName(details.guestName || "");
      setGuestPhoneNumber(details.guestPhoneNumber || "");
      setGuestType(details.guestType || "");
      setGuestMeal(details.guestMeal?.toLowerCase() === "yes" || false); // here
      setSector(
        sectors?.find((sec) => sec?.value === details?.sector?.id) || null
      );
      setComeFrom(details.comeFrom || "");
      setComeDate(details.comeDate || "");
      setGoDate(details.goDate || "");
      setCrBy(details.crBy || "");
      setAppBy(details.appBy || "");
      setGuestDetails(details.guestDetails || "");
      setNote(details.note || "");
      setStatus(details.status || "");
    }
  }, [details, sectors]);

  // UX state
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  async function onConfirm() {
    setLoading(true);
    try {
      setSuccess("");
      setError("");

      if (selectedSectors.length === 0) {
        throw new Error("Please select a sector!");
      }

      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("guestName", guestName);
      payload.append("guestPhoneNumber", guestPhoneNumber);
      payload.append("guestType", guestType);
      payload.append("guestMeal", guestMeal ? "Yes" : "No");

      selectedSectors.forEach((sec) => {
        payload.append("sectorIds[]", sec?.value);
      });

      payload.append("comeFrom", comeFrom);
      payload.append("comeDate", comeDate);
      payload.append("goDate", goDate);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("guestDetails", guestDetails);
      payload.append("note", note);
      payload.append("status", status);

      const svc = new GuestService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Guest updated successfully";
      setSuccess(msg);
      await onSuccess();
      toast.success(msg);
    } catch (err) {
      setError(
        err?.response?.data?.message || err?.message || "Something went wrong!"
      );
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const secData = await new SectorService().getSecList();

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isFarm) ? "Farm" : "Not Farm"})`,
        value: sec?.id,
        code: sec?.sectorCode,
      }));

      setSectors(secs);
    } catch (err) {
      console.log(err);
    }
  }

  // populate selected sectors from details
  function popSelectedSectors(data) {
    const tempSectors = data?.sectors?.map((sec) => ({
      value: sec?.id,
      label: sectorLabelOf(sec),
      code: sec?.sectorCode,
    }));

    setSelectedSectors(tempSectors);
  }

  useEffect(() => {
    if (open) {
      onOpen();
      getSupplements();
    }
  }, [open]);

  useEffect(() => {
    popSelectedSectors(details);
  }, [details]);

  return (
    <UpdateModal
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Guest"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="flex gap-4">
          <div className="w-1/2">
            <Textinput
              label="Guest Name"
              placeholder="Enter Guest Name here"
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              required
            />
            <Checkbox
              label="Guest Meal"
              type="checkbox"
              value={guestMeal}
              onChange={() => setGuestMeal(!guestMeal)}
              activeClass="outline-1 outline-primary-500 bg-primary-500"
            />
            <Textinput
              label="Come From"
              placeholder="Guest Come From here"
              type="text"
              value={comeFrom}
              onChange={(e) => setComeFrom(e.target.value)}
              required
            />
            <Textinput
              label="Come Date"
              placeholder="Come Date"
              type="date"
              value={comeDate}
              onChange={(e) => setComeDate(e.target.value)}
              required
            />
            <Textarea
              label="Guest Details"
              placeholder="Guest Details here"
              value={guestDetails}
              onChange={(e) => setGuestDetails(e.target.value)}
            />
          </div>
          <div className="w-1/2">
            <Textinput
              label="Phone Number"
              placeholder="Enter Phone No"
              type="text"
              value={guestPhoneNumber}
              onChange={(e) => setGuestPhoneNumber(e.target.value)}
              required
            />
            <Select
              label="Guest Type"
              placeholder="Select Guest Type"
              options={[
                { label: "Contractual", value: "Contractual" },
                { label: "Visited", value: "Visited" },
                { label: "Out Country", value: "Out Country" },
              ]}
              value={guestType}
              onChange={(e) => setGuestType(e.target.value)}
              required
            />
            <div className="my-2">
              <label className="form-label">Sectors</label>
              <Select2
                className="react-select"
                classNamePrefix="select"
                options={sectors}
                value={selectedSectors}
                onChange={setSelectedSectors}
                isMulti
              />
            </div>
            <Textinput
              label="Go Date"
              placeholder="Co Date"
              type="date"
              value={goDate}
              onChange={(e) => setGoDate(e.target.value)}
              required
            />
            <Textarea
              label="Note"
              placeholder="Note Details here"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateGuestModal;
