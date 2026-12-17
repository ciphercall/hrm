import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  loadGoogleMaps,
  onMapsAuthFailure,
  renderLocationMap,
} from "./googleMaps";

const POPOVER_WIDTH = 320;
const POPOVER_MAP_HEIGHT = 200;
const POPOVER_CAPTION_HEIGHT = 44;
const POPOVER_GAP = 8;

// Floating map card shown when the user hovers a punch location. Positioned
// below the anchor when there is room, otherwise above it, clamped to the
// viewport. Keeps itself open while hovered (the caller wires the same
// open/close timers used by the trigger element).
export default function PunchLocationMap({
  location,
  anchorRect,
  label,
  onMouseEnter,
  onMouseLeave,
}) {
  const [failed, setFailed] = useState(false);
  const mapRef = useRef(null);
  const caption = [location.address, location.coords]
    .filter(Boolean)
    .join(" · ");
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${location.lat},${location.lng}`;
  useEffect(() => {
    const element = mapRef.current;
    if (!element) return;
    let active = true;

    // A key Google rejects (billing/API/referrer) loads the script fine and then
    // fails at map init, so the loader result alone cannot catch it.
    const unsubscribe = onMapsAuthFailure(() => {
      if (active) setFailed(true);
    });

    loadGoogleMaps()
      .then((ready) => {
        if (!active || !mapRef.current) return;

        // No key, a blocked key or an offline browser are all "maps are not
        // available here": show the caption instead of an empty canvas.
        if (!ready) {
          setFailed(true);
          return;
        }

        const map = renderLocationMap(mapRef.current, {
          lat: location.lat,
          lng: location.lng,
          title: label || "Punch location",
        });

        if (!map) {
          setFailed(true);
          return;
        }

        window.google?.maps?.event?.trigger?.(map, "resize");
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [location.lat, location.lng, label]);
  const totalHeight = POPOVER_MAP_HEIGHT + POPOVER_CAPTION_HEIGHT;
  let top = anchorRect.bottom + POPOVER_GAP;
  if (top + totalHeight > window.innerHeight - POPOVER_GAP) {
    top = Math.max(POPOVER_GAP, anchorRect.top - totalHeight - POPOVER_GAP);
  }
  let left = anchorRect.left + anchorRect.width / 2 - POPOVER_WIDTH / 2;
  left = Math.max(
    POPOVER_GAP,
    Math.min(left, window.innerWidth - POPOVER_WIDTH - POPOVER_GAP)
  );
  return createPortal(
    <div
      className="punch-location-map"
      role="dialog"
      aria-label={`Map of ${label || "punch location"}`}
      style={{ top, left }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {failed ? (
        <div className="punch-location-map-fallback">
          <span>{caption || "No GPS"}</span>
          <a
            className="punch-location-map-fallback-link"
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open in Google Maps
          </a>
        </div>
      ) : (
        <div
          ref={mapRef}
          className="punch-location-map-canvas"
          aria-hidden="true"
        />
      )}
      <div className="punch-location-map-caption">{caption}</div>
    </div>,
    document.body
  );
}
