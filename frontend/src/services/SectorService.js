import ServiceBase from "./ServiceBase";
import { sectorCodeOf } from "../utils/sectorDisplay.js";

/**
 * Shared option/table label for a sector: `Name (code)`.
 * `sectorCode` is system-managed; missing codes fall back to the plain name.
 */
export function sectorLabel(sector, options = {}) {
  if (sector === null || sector === undefined) return "—";

  const explicitName = options?.name;
  const name =
    (explicitName !== null &&
    explicitName !== undefined &&
    String(explicitName).trim() !== ""
      ? String(explicitName).trim()
      : "") ||
    String(sector?.name || sector?.sectorName || sector?.messName || "").trim();

  const code = sectorCodeOf(sector);

  if (!name) return code === null ? "—" : `Sector #${code}`;
  return code === null ? name : `${name} (${code})`;
}

/**
 * Pull the row array out of whatever envelope the endpoint used.
 *
 * The same sector data arrives as `{data:[…]}`, `{data:{data:[…]}}` (paginated)
 * and occasionally bare. Returning `undefined` here used to surface as an empty
 * dropdown with no error, or as `x.map is not a function`, which is why the
 * sector picker "sometimes" failed to load.
 */
export function unwrapRows(res, depth = 0) {
  if (Array.isArray(res)) return res;
  if (res === null || res === undefined || depth > 3) return [];

  const inner = res?.data;
  if (Array.isArray(inner)) return inner;
  if (inner && typeof inner === "object") return unwrapRows(inner, depth + 1);

  return [];
}

class SectorService extends ServiceBase {
  async getAll() {
    try {
      const url = `${this.baseURL}/api/v1/sectors`;
      const res = await this.axios.get(url);

      return unwrapRows(res);
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/sectors/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/sectors`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/sectors/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/sectors/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/sec/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async options() {
    try {
      const list = await this.getAll();
      const optionList = (list || []).map((item) => {
        const code = sectorCodeOf(item);

        return {
          value: item?.id,
          label: sectorLabel(item),
          code,
          sectorCode: code,
        };
      });

      return optionList;
    } catch (err) {
      console.log(err);
      // Callers spread/map this result, so an undefined return used to become
      // "undefined is not iterable" far away from the real failure.
      return [];
    }
  }

  async getSecList() {
    try {
      const url = `${this.baseURL}/api/v1/getsectorlisturl`;
      const res = await this.axios.get(url);
      return unwrapRows(res);
    } catch (err) {
      throw err;
    }
  }

  async getMealProviders() {
    try {
      const url = `${this.baseURL}/api/v1/getsectorlisturl?mealProvider=1`;
      const res = await this.axios.get(url);
      const list = res?.data?.data || [];

      const optList = list?.map((item) => {
        const code = sectorCodeOf(item);

        return {
          value: item?.id,
          label: sectorLabel(item, { name: item?.messName || item?.name }),
          code,
          sectorCode: code,
        };
      });

      return optList;
    } catch (err) {
      throw err;
    }
  }
}

export default SectorService;
