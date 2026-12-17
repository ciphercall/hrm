import React, { useRef, useState } from "react";
import dayjs from "dayjs";
import Icon from "@/components/ui/Icon";
import PunchLocationMap from "../../PunchLocationMap";
import { attendanceLabels } from "../../sectorSummaryFields";
import { minutes as minutesText } from "../../teamAttendanceFields";

/**
 * One day-card cell of the check-ins grid: status letter with an optional late
 * badge, then separate IN / OUT lines with punch time, device icon and GPS pin.
 * Rows come from the attendance-history report (`dailyRows`); `dayStatus` is
 * the backend punch-truth letter, falling back to the stored type's first
 * letter while an older backend is in front of a newer frontend.
 */

const MAP_OPEN_DELAY = 150;
const MAP_CLOSE_DELAY = 200;

const hasCoords = (lat, lng) =>
  lat !== null && lat !== undefined && lat !== "" &&
  lng !== null && lng !== undefined && lng !== "";

const fmtTime = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("HH:mm") : null;

/** Compact map-pin trigger: same hover/click/keyboard popup behavior as
 *  `PunchMeta`, but icon-only so it fits a day cell. */
function LocationPin({ lat, lng, address, label }) {
  const [mapOpen, setMapOpen] = useState(false);
  const timerRef = useRef(null);
  const anchorRef = useRef(null);
  const canMap = hasCoords(lat, lng);
  const location = {
    lat: canMap ? Number(lat) : null,
    lng: canMap ? Number(lng) : null,
    address: address || "",
    coords: canMap ? `${Number(lat).toFixed(6)}, ${Number(lng).toFixed(6)}` : "",
  };

  if (!canMap) return null;

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };
  const openMap = () => {
    clearTimer();
    timerRef.current = setTimeout(() => setMapOpen(true), MAP_OPEN_DELAY);
  };
  const closeMap = () => {
    clearTimer();
    timerRef.current = setTimeout(() => setMapOpen(false), MAP_CLOSE_DELAY);
  };
  const toggleMap = () => {
    clearTimer();
    setMapOpen((current) => !current);
  };

  return (
    <>
      <span
        ref={anchorRef}
        role="button"
        tabIndex={0}
        className="checkin-pin checkin-pin--on"
        title="Show captured location on map"
        aria-label={label}
        onMouseEnter={openMap}
        onMouseLeave={closeMap}
        onClick={toggleMap}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            toggleMap();
          }
        }}
      >
        <Icon icon="heroicons:map-pin" />
      </span>
      {mapOpen && (
        <PunchLocationMap
          location={location}
          label={label}
          anchorRect={
            anchorRef.current?.getBoundingClientRect() || {
              top: 0,
              bottom: 0,
              left: 0,
              width: 0,
            }
          }
          onMouseEnter={openMap}
          onMouseLeave={closeMap}
        />
      )}
    </>
  );
}

function deviceIconFor(row, side) {
  const type = String(row[`${side}DeviceType`] || "").toLowerCase();
  if (row.source === "manual") return "heroicons:pencil-square";
  if (type === "zkteco" || type === "hikvision") return "heroicons:finger-print";
  if (type === "android") return "heroicons:device-phone-mobile";
  return "heroicons:clock";
}

function deviceTitle(row, side) {
  const type = String(row[`${side}DeviceType`] || "").toLowerCase();
  const identifier = row[`${side}DeviceIdentifier`] || "";
  const biometric = row[`${side}BiometricMethod`] || "";
  const parts = [];
  if (row.source === "manual") parts.push("Manual entry");
  else if (type === "zkteco") parts.push("ZKTeco device");
  else if (type === "hikvision") parts.push("Hikvision device");
  else if (type === "android") parts.push("Android app");
  else parts.push("Punch");
  if (identifier) parts.push(String(identifier));
  if (biometric) parts.push(String(biometric));
  const match = row[`${side}DeviceMatch`];
  if (match === "same") parts.push("device of this sector");
  else if (match === "other") parts.push("device of another sector");
  return parts.join(" · ");
}

function inTimeState(row, officeStart, toleranceMinutes) {
  if (!row.inTime || !officeStart) return "";
  const start = dayjs(`${row.date} ${officeStart}`);
  const punch = dayjs(row.inTime);
  if (!start.isValid() || !punch.isValid()) return "";
  const deadline = start.add(Math.max(0, Number(toleranceMinutes || 0)), "minute");
  if (punch.isBefore(start)) return " is-early";
  if (punch.isAfter(deadline)) return " is-late-time";
  return "";
}

function PunchLine({ row, side, officeStart, toleranceMinutes }) {
  const time = row[`${side}Time`];
  const labelTime = fmtTime(time);
  const match = row[`${side}DeviceMatch`];
  const isOther = match === "other";
  const sideState =
    side === "in" ? inTimeState(row, officeStart, toleranceMinutes) : "";
  const lat = side === "in" ? row.inLat ?? row.lat : row.outLat;
  const lng = side === "in" ? row.inLng ?? row.lng : row.outLng;
  const address =
    side === "in" ? row.inAddress ?? row.address : row.outAddress;

  return (
    <div
      className={`checkin-punch${isOther ? " is-other-sector" : ""}${
        labelTime ? "" : " is-missing"
      }`}
    >
      <span
        className={`checkin-punch-side checkin-punch-side--${side}`}
        role="img"
        aria-label={side === "in" ? "Check-in" : "Check-out"}
        title={side === "in" ? "Check-in" : "Check-out"}
      >
        <Icon
          icon={
            side === "in"
              ? "heroicons:arrow-right-on-rectangle"
              : "heroicons:arrow-left-on-rectangle"
          }
        />
      </span>
      <span
        className={`checkin-punch-time${sideState}`}
        title={time ? dayjs(time).format("DD MMM YYYY HH:mm") : "No punch"}
      >
        {labelTime || "—"}
      </span>
      {labelTime && (
        <span
          className={`checkin-device-icon${isOther ? " is-other" : ""}`}
          title={deviceTitle(row, side)}
        >
          <Icon icon={deviceIconFor(row, side)} />
        </span>
      )}
      {labelTime && (
        <LocationPin
          lat={lat}
          lng={lng}
          address={address}
          label={`${side === "in" ? "Check-in" : "Check-out"} location · ${
            row.date || ""
          }`}
        />
      )}
    </div>
  );
}

export function dayLetter(row) {
  if (row.dayStatus) return row.dayStatus;
  const first = String(row.attendanceType || "").slice(0, 1).toUpperCase();
  return "PALH".includes(first) ? first : "—";
}

export function isLateRow(row) {
  if (row.isLate !== undefined && row.isLate !== null) return Boolean(row.isLate);
  return (
    String(row.attendanceType || "").toLowerCase() !== "holiday" &&
    (Number(row.lateMinutes || 0) > 0 || Number(row.dynamicLateMinutes || 0) > 0)
  );
}

export default function CheckinDayCell({ row, officeStart, toleranceMinutes }) {
  const letter = dayLetter(row);
  const label = attendanceLabels[letter] || "Not recorded";
  const lateFlag = isLateRow(row) && letter === "P";
  const lateMinutes = Math.max(
    Number(row.dynamicLateMinutes || 0),
    Number(row.lateMinutes || 0)
  );
  const otherSector =
    row.inDeviceMatch === "other" || row.outDeviceMatch === "other";
  const mismatch = letter === "P" && otherSector;

  return (
    <div className="checkin-day">
      <span
        className={`attendance-mark attendance-${letter}${
          mismatch ? " attendance-other-sector" : ""
        }`}
        title={`${dayjs(row.date).format("DD MMM YYYY")}: ${label}${
          lateFlag ? ` · Late ${lateMinutes} min` : ""
        }${mismatch ? " · punched from another sector's device" : ""}`}
      >
        {letter}
        {lateFlag && (
          <span
            className="checkin-late-badge"
            title={`Late by ${lateMinutes} min`}
          >
            <Icon icon="heroicons:clock" />
          </span>
        )}
      </span>
      <PunchLine
        row={row}
        side="in"
        officeStart={officeStart}
        toleranceMinutes={toleranceMinutes}
      />
      <PunchLine row={row} side="out" />
      {Number(row.workMinutes || 0) > 0 && (
        <span className="checkin-work" title="Working time this day">
          {minutesText(row.workMinutes)}
        </span>
      )}
    </div>
  );
}
