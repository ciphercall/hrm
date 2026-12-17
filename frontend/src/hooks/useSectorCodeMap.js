import { useCallback, useEffect, useMemo, useState } from 'react';
import SectorService from '@/services/SectorService';
import { sectorCodeOf, sectorCodeText, sectorNameOf } from '@/utils/sectorDisplay';

/**
 * Builds a `Map<sectorId, sector>` from the HRM sector list so transaction rows
 * that only carry `sectorId` / `sectorName` can still show `Name (code)`.
 *
 * Never invents a code: missing entries resolve to `null` and render as `—`.
 */
export default function useSectorCodeMap() {
  const [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const service = new SectorService();

    async function load() {
      try {
        let list = await service.getSecList();
        if (!Array.isArray(list) || list.length === 0) {
          list = await service.getAll();
        }
        if (!active) return;
        setSectors(Array.isArray(list) ? list : []);
      } catch (err) {
        if (!active) return;
        setSectors([]);
        setError('Unable to load sector codes.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  const byId = useMemo(() => {
    const map = new Map();
    sectors.forEach(sector => {
      if (sector?.id === null || sector?.id === undefined) return;
      map.set(String(sector.id), sector);
    });
    return map;
  }, [sectors]);

  const codeFor = useCallback(
    id => (id === null || id === undefined ? null : sectorCodeOf(byId.get(String(id)))),
    [byId]
  );

  const labelFor = useCallback(
    id => {
      if (id === null || id === undefined) return '—';
      const sector = byId.get(String(id));
      if (!sector) return '—';
      const name = sectorNameOf(sector);
      const code = sectorCodeText(sector);
      if (!name) return code;
      return code === '—' ? name : `${name} (${code})`;
    },
    [byId]
  );

  return { sectors, byId, codeFor, labelFor, loading, error };
}

export { useSectorCodeMap };
