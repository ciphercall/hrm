// Google Maps integration for the attendance pages. Mirrors the lazy script
// loader in the attendance backend resources/js/google-maps-loader.js:
// the Maps JavaScript API is injected on demand and cached for the session.

const scriptId = "hrm-google-maps-js";
const callbackName = "__hrmGoogleMapsReady";
let loadingPromise = null;
let authFailed = false;
const authFailureListeners = new Set();

export function googleMapsKey() {
  return import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() || "";
}

// Advanced Markers and styled maps need a Map ID. DEMO_MAP_ID is Google's
// public testing ID: it keeps the pin rendering and the console warning
// ("initialized without a valid Map ID") silent until the deployment sets a real one.
export function googleMapsMapId() {
  return import.meta.env.VITE_GOOGLE_MAPS_MAP_ID?.trim() || "DEMO_MAP_ID";
}

// Google calls window.gm_authFailure when a map is built with a key whose Cloud
// project is not authorized (billing disabled, API not enabled, referrer
// blocked). It is the only signal for that case: the script itself loads and
// exposes a usable namespace, so `onerror` never fires and the canvas would
// otherwise stay empty while Google paints its own error overlay.
function registerAuthFailureHook() {
  if (typeof window.gm_authFailure === "function") return;
  window.gm_authFailure = () => {
    authFailed = true;
    authFailureListeners.forEach((listener) => {
      try {
        listener();
      } catch (error) {
        /* one broken subscriber must not break the others */
      }
    });
  };
}

export function mapsAuthFailed() {
  return authFailed;
}

// Subscribe to authorization failures and fire immediately when one already
// happened. Returns an unsubscribe function.
export function onMapsAuthFailure(listener) {
  authFailureListeners.add(listener);
  if (authFailed) listener();
  return () => authFailureListeners.delete(listener);
}

export function loadGoogleMaps() {
  if (window.google?.maps) return Promise.resolve(!authFailed);
  if (loadingPromise) return loadingPromise;
  const key = googleMapsKey();

  // No key is a normal configuration, not an error: rejecting here produced an
  // unhandled rejection in every caller and made the console look broken on
  // pages that only *might* show a map.
  if (!key) {
    return Promise.resolve(false);
  }

  registerAuthFailureHook();

  loadingPromise = new Promise((resolve) => {
    const existing = document.getElementById(scriptId);
    if (existing) {
      if (window.google?.maps) {
        resolve(!authFailed);
        return;
      }
      existing.addEventListener("load", () => resolve(!authFailed));
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    // `loading=async` requires the callback bootstrap: with it `onload` fires
    // before the namespace is usable, and loading without it logs Google's
    // suboptimal-loading warning.
    window[callbackName] = () => resolve(!authFailed);

    const params = new URLSearchParams({
      key,
      loading: "async",
      callback: callbackName,
      libraries: "marker",
    });

    const script = document.createElement("script");
    script.id = scriptId;
    script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
    script.async = true;
    script.defer = true;
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
  return loadingPromise;
}

// Reverse-geocode a punch into a human street address. Results are cached per
// coordinate (employees at one site share a location) and a small queue keeps
// concurrent requests within the Geocoder quota. Resolves null on any failure
// so callers can fall back to the stored address.
const geocodeCache = new Map();
const geocodeQueue = [];
let runningGeocodes = 0;
const MAX_CONCURRENT_GEOCODES = 3;

function runGeocodeJob() {
  if (runningGeocodes >= MAX_CONCURRENT_GEOCODES || geocodeQueue.length === 0)
    return;
  runningGeocodes += 1;
  geocodeQueue
    .shift()()
    .finally(() => {
      runningGeocodes -= 1;
      runGeocodeJob();
    });
}

// Google often leads the formatted address with a Plus Code (e.g.
// "Q734+4J4, Jummapara Rd, Rangpur, Bangladesh") where street addressing
// is sparse — prefer a street-led result and strip a leading Plus Code so
// the address reads as a normal human-readable street address.
const PLUS_CODE_RE = /^[2-9CFGHJMPQRVWX]{2,}\+[2-9CFGHJMPQRVWX]{2,}[,\s]*/;

export function humanReadableAddress(results) {
  const withStreet = results?.find(
    (result) =>
      result.formatted_address && !PLUS_CODE_RE.test(result.formatted_address)
  );
  const address = (withStreet || results?.[0])?.formatted_address || "";
  return address.replace(PLUS_CODE_RE, "").trim() || null;
}

export function reverseGeocode(lat, lng) {
  const cacheKey = `${lat},${lng}`;
  if (geocodeCache.has(cacheKey)) return geocodeCache.get(cacheKey);
  const pending = new Promise((resolve) => {
    geocodeQueue.push(() =>
      loadGoogleMaps()
        .then(
          (ready) =>
            new Promise((resolveAddress) => {
              if (!ready || authFailed || !window.google?.maps?.Geocoder) {
                resolveAddress(null);
                return;
              }
              const geocoder = new window.google.maps.Geocoder();
              geocoder.geocode(
                { location: { lat, lng } },
                (results, status) => {
                  resolveAddress(
                    status === "OK" ? humanReadableAddress(results) : null
                  );
                }
              );
            })
        )
        .then((formatted) => resolve(formatted))
        .catch(() => resolve(null))
    );
  });
  geocodeCache.set(cacheKey, pending);
  runGeocodeJob();
  return pending;
}

export function renderLocationMap(container, { lat, lng, title = "" }) {
  if (authFailed) return null;
  const maps = window.google?.maps;
  if (!maps || typeof maps.Map !== "function") return null;

  const map = new maps.Map(container, {
    center: { lat, lng },
    zoom: 16,
    scrollwheel: false,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: false,
    mapId: googleMapsMapId(),
  });

  // google.maps.Marker is deprecated in favour of AdvancedMarkerElement, which
  // needs the Map ID above.
  if (title && maps.marker?.AdvancedMarkerElement) {
    new maps.marker.AdvancedMarkerElement({
      position: { lat, lng },
      map,
      title,
    });
  }
  return map;
}
