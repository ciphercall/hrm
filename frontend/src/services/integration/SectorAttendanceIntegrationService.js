import { integrationGet } from "./IntegrationApiClient";

/**
 * Public ZKTeco integration endpoint (no JWT) that returns every employee of a
 * sector with their daily punch records (times, device, GPS lat/lng + address).
 * Used by the attendance-write page to pre-fill the daily grid.
 */
export async function fetchSectorAttendance(sectorId, date, options = {}) {
  if (!sectorId || !date) {
    throw new Error("Sector and date are required to load ZKTeco attendance.");
  }

  const res = await integrationGet(
    "v1/sector-attendance",
    { start_date: date, end_date: date, sector_id: sectorId },
    options
  );

  return { employees: res?.data ?? [], meta: res?.meta ?? null };
}
