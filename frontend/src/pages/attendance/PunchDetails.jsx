import React, { useEffect, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";
import { value } from "./attendanceFields";
import {
  BIOMETRIC_METHOD_LABELS,
  integrityFlagEntries,
} from "./attendanceWriteMerge";
import { reverseGeocode } from "./googleMaps";
import PunchLocationMap from "./PunchLocationMap";

// Read-only ZKTeco punch details shared by the attendance write and details pages.

// Backend-reported integrity markers (lateness, GPS accuracy, flags). Nothing
// here recomputes lateness from the shift window.
export function PunchIntegrityMarkers({ punch }) {
  if (!punch) return null;
  const lateMinutes = Number(punch.lateMinutes);
  const late = Number.isFinite(lateMinutes) && lateMinutes > 0;
  const outside = punch.outsideWindow === true;
  const accuracy =
    punch.gpsAccuracyMeters === null || punch.gpsAccuracyMeters === undefined
      ? null
      : Number(punch.gpsAccuracyMeters);
  const flags = integrityFlagEntries(punch.integrityFlags);
  if (!late && !outside && accuracy === null && !flags.length) return null;

  return (
    <>
      {(late || outside) && (
        <span
          className="attendance-write-source late"
          title={
            outside
              ? `Outside shift window${
                  late ? ` · ${Math.round(lateMinutes)} minutes late` : ""
                }`
              : `${Math.round(lateMinutes)} minutes late`
          }
        >
          <Icon icon="heroicons:clock" />
          {late ? `Late · ${Math.round(lateMinutes)} min` : "Late"}
        </span>
      )}
      {accuracy !== null && Number.isFinite(accuracy) && (
        <span className="attendance-write-gps" title="GPS accuracy of this fix">
          <Icon icon="heroicons:map-pin" />
          GPS ±{Math.round(accuracy)}m
        </span>
      )}
      {flags.length > 0 && (
        <span
          className="attendance-write-source integrity"
          title={`Integrity flags · ${flags
            .map((flag) => `${flag.label}: ${flag.value}`)
            .join(" · ")}`}
        >
          <Icon icon="heroicons:exclamation-triangle" />
          Integrity flag
        </span>
      )}
    </>
  );
}

export function PunchSourceChips({ punch }) {
  if (!punch?.hasPunch) return null;
  const biometric = punch.sources?.biometricMethod;
  return (
    <>
      {punch.sources?.zkteco && (
        <span
          className="attendance-write-source zkteco"
          title="Punched on the ZKTeco machine"
        >
          <Icon icon="heroicons:finger-print" />
          ZKTeco
        </span>
      )}
      {punch.sources?.android && (
        <span
          className="attendance-write-source android"
          title="Punched via the Android app"
        >
          <Icon icon="heroicons:device-phone-mobile" />
          Android
        </span>
      )}
      {biometric && (
        <span
          className="attendance-write-source biometric"
          title={`${BIOMETRIC_METHOD_LABELS[biometric]} biometric punch`}
        >
          <Icon
            icon={
              biometric === "face"
                ? "heroicons:face-smile"
                : "heroicons:finger-print"
            }
          />
          {BIOMETRIC_METHOD_LABELS[biometric]}
        </span>
      )}
    </>
  );
}

const MAP_OPEN_DELAY = 150;
const MAP_CLOSE_DELAY = 200;

// The stored address is a Plus Code; swap it for the reverse-geocoded street
// address once Google resolves the punch coordinates (falls back to the
// stored address on failure or when no coordinates exist).
function useReadableAddress(location) {
  const [text, setText] = useState(location?.address || "");
  useEffect(() => {
    setText(location?.address || "");
    // Latitude 0 is a real coordinate (the equator), so a falsy check would
    // silently skip reverse geocoding for it.
    if (location?.lat == null || location?.lng == null) return;
    let active = true;
    reverseGeocode(location.lat, location.lng)
      .then((formatted) => {
        if (active && formatted) setText(formatted);
      })
      .catch(() => {
        // The stored address stays in place when geocoding is unavailable.
      });
    return () => {
      active = false;
    };
  }, [location?.lat, location?.lng, location?.address]);
  return text;
}

export function PunchMeta({
  punch,
  side,
  deviceType,
  deviceIdentifier,
  location,
  deviceLabel,
  hasPunch,
  markers,
}) {
  const [mapOpen, setMapOpen] = useState(false);
  const timerRef = useRef(null);
  const anchorRef = useRef(null);
  // Markers describe the punch pair, so they render once (on the IN side).
  const markerSource = markers ?? punch ?? null;
  const resolvedHasPunch =
    hasPunch !== undefined
      ? hasPunch
      : (punch?.hasPunch ?? Boolean(deviceType || deviceIdentifier));
  const resolvedDeviceType =
    deviceType ??
    (punch?.sources?.zkteco
      ? "zkteco"
      : punch?.sources?.android
      ? "android"
      : null);
  const resolvedLocation =
    location ??
    (punch ? (side === "in" ? punch.inLocation : punch.outLocation) : null);
  const resolvedLabel =
    deviceLabel ??
    deviceIdentifier ??
    punch?.deviceLabel ??
    resolvedDeviceType;
  const locationText = useReadableAddress(resolvedLocation);
  if (!resolvedHasPunch)
    return (
      <span className="attendance-write-punch-meta muted">No ZKTeco punch</span>
    );
  const deviceIcon =
    resolvedDeviceType === "zkteco" ? "heroicons:finger-print" : "heroicons:device-phone-mobile";
  const canMap = Boolean(resolvedLocation?.lat && resolvedLocation?.lng);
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
  const mapHandlers = canMap
    ? {
        ref: anchorRef,
        role: "button",
        tabIndex: 0,
        onMouseEnter: openMap,
        onMouseLeave: closeMap,
        onClick: toggleMap,
        onKeyDown: (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            toggleMap();
          }
        },
      }
    : {};
  return (
    <span className="attendance-write-punch-meta">
      <span title="Punch device">
        <Icon icon={deviceIcon} />
        <span className="attendance-write-punch-text">{value(resolvedLabel)}</span>
      </span>
      <span
        {...mapHandlers}
        title={canMap ? "Show location on map" : "Punch location"}
      >
        <Icon icon="heroicons:map-pin" />
        <span className="attendance-write-punch-text">
          {locationText || "No GPS"}
        </span>
      </span>
      {markerSource && side !== "out" && (
        <PunchIntegrityMarkers punch={markerSource} />
      )}
      {mapOpen && canMap && resolvedLocation && (
        <PunchLocationMap
          location={resolvedLocation}
          label={`${value(resolvedLabel)} ${side === "in" ? "in" : "out"} punch`}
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
    </span>
  );
}
