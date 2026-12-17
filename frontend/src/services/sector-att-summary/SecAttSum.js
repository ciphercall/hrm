import dayjs from "dayjs";

import ServiceBase from "../ServiceBase";
import GenerateMap from "./GenerateMap";

class SecAttSum extends ServiceBase {
  constructor() {
    super();
    this.records = [];
    this.mappedRecords = null;
    this.resultRecords = null;
  }

  async getAll(sectorId, startDate, endDate, config = {}) {
    try {
      const url = `${this.baseURL}/api/v1/att-records-with-filter?startDate=${startDate}&endDate=${endDate}&sectorId=${sectorId}`;

      const res = await this.axios.get(url, config);

      this.records = res?.data?.data || [];
      return this;
    } catch (err) {
      throw err;
    }
  }

  mergeBySectorId() {
    const attSectorMap = {};

    this.records?.forEach((record) => {
      let key = `${record.sectorId}#${dayjs(record.date).format("YYYY-MM-DD")}`;
      let payload = { ...record, attendanceDetails: record.attendance || [] };

      if (attSectorMap[key]) {
        let existingPayload = attSectorMap[key];
        existingPayload.attendanceDetails = [
          ...existingPayload.attendanceDetails,
          ...payload.attendanceDetails,
        ];
      } else {
        attSectorMap[key] = payload;
      }
    });

    this.mappedRecords = attSectorMap;

    return this;
  }
  mapToArray() {
    let resultArr = Object.values(this.mappedRecords)
      .map((value) => ({
        sectorId: value.sectorId,
        attendanceDetails: value.attendanceDetails,
        date: value?.date,
      }))
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    this.resultRecords = resultArr;

    const attendance = new GenerateMap(this.resultRecords || []);
    return attendance;
  }
}

export default SecAttSum;
