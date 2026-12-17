import dayjs from "dayjs";
import ServiceBase from "./ServiceBase";

class ContractualWorkerService extends ServiceBase {
  // Preserve pagination metadata for the shared directory table.
  async getAllPaginated(params = {}, config = {}) {
    const res = await this.axios.get(
      `${this.baseURL}/api/v1/contractual-worker`,
      { ...config, params }
    );
    return res.data;
  }

  async getAll(
    start = "",
    end = "",
    workerType = "",
    status = "",
    name = "",
    mobile = "",
    conWorkerId = "",
    page = 1
  ) {
    try {
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/contractual-worker?name=${name}&mobile=${mobile}&conWorkerId=${conWorkerId}&workerType=${workerType}&status=${status}&startDate=${start}&endDate=${end}&page=${page}`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/contractual-worker/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v1/contractual-worker`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v1/contractual-worker/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/contractual-worker/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/contractual-worker/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getList(date = "", name = "", mobile = "", workerType = "") {
    try {
      const url = `${this.baseURL}/api/v1/contractual-workers-list`;
      const res = await this.axios.get(url, {
        params: { name, mobile, workerType, date },
      });

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
  // ⬇⬇ FIXED: date-key mapping used inside tabulizeTrack
  async getTrack(workerId, from, to) {
    try {
      const url = `${this.baseURL}/api/v1/contractual-worker-track/${workerId}?dateFrom=${from}&dateTo=${to}`;
      const res = await this.axios.get(url);
      const raw = res?.data?.data || [];
      return this.tabulizeTrack(raw, from, to);
    } catch (err) {
      throw err;
    }
  }

  /**
   * Convert sparse API rows into full calendar rows for [from..to]
   * Uses YYYY-MM-DD as key (no more index-based collisions).
   * Adds a trailing "Total" row for compatibility with existing UI.
   */
  tabulizeTrack(track = [], from, to) {
    let f = dayjs(from).startOf("day");
    let t = dayjs(to).startOf("day");
    if (!f.isValid() || !t.isValid()) return [];
    if (f.isAfter(t)) [f, t] = [t, f];

    // 1) Build a date-keyed map from API rows
    const map = new Map();
    for (const r of track) {
      const rawDate = r?.cwDate || r?.date || r?.attDate || r?.created_at;
      if (!rawDate || !dayjs(rawDate).isValid()) continue;
      const key = dayjs(rawDate).format("YYYY-MM-DD");

      const att = Number(r?.attendance ?? r?.workAttendance ?? 0);
      const meals =
        Number(r?.breakfast ?? 0) +
        Number(r?.lunch ?? 0) +
        Number(r?.dinner ?? 0) +
        Number(r?.mealCount ?? 0);

      const prev = map.get(key) || {
        attendance: 0,
        mealCount: 0,
        sectorName: "",
        paymentStatus: "",
        status: "",
      };

      prev.attendance += att;
      prev.mealCount += meals;
      prev.sectorName =
        (r?.sectorName ?? r?.sector?.name ?? prev.sectorName) || "";
      prev.paymentStatus = (r?.paymentStatus ?? prev.paymentStatus) || "";
      prev.status = (r?.status ?? prev.status) || "";

      map.set(key, prev);
    }

    // 2) Calendarize every day in the range
    const history = [];
    let totalPresent = 0;
    let totalMeals = 0;

    for (let d = f.clone(); !d.isAfter(t); d = d.add(1, "day")) {
      const key = d.format("YYYY-MM-DD");
      const hit = map.get(key);

      const attendance = hit ? Number(hit.attendance) : 0;
      const mealCount = hit ? Number(hit.mealCount) : 0;

      history.push({
        attendance,
        mealCount,
        date: d.format("MMMM, DD, YYYY"),
        sectorName: hit ? hit.sectorName || "N/A" : "N/A",
        paymentStatus: hit ? hit.paymentStatus || "N/A" : "N/A",
        status: hit ? hit.status || "N/A" : "N/A",
      });

      totalPresent += attendance;
      totalMeals += mealCount;
    }

    // 3) trailing Total row (kept for your header logic)
    history.push({
      attendance: totalPresent,
      mealCount: totalMeals,
      date: "Total",
      sectorName: "",
      paymentStatus: "",
      status: "",
    });

    return history;
  }
}

export default ContractualWorkerService;
