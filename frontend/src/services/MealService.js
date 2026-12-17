import dayjs from "dayjs";
import EmployeeFacilityService from "./EmployeeFacilityService";
import GuestService from "./GuestService";
import ServiceBase from "./ServiceBase";

class MealService extends ServiceBase {
  async getAllPaginated(params = {}, config = {}) {
    const res = await this.axios.get(`${this.baseURL}/api/v1/meal`, {
      ...config,
      params,
    });
    return res.data;
  }

  // async mergeEmployees(sectorId) {
  //   try {

  //     const facList = await new EmployeeFacilityService().getAll(
  //       sectorId,
  //       '',
  //       'approved',
  //       '',
  //       1
  //     );

  //     const empList = facList.map((fac) => ({
  //       empId: fac?.employeeIdString,
  //       empName: fac?.employeeName,
  //       employeeId: fac?.employeeId,
  //       sectorId: fac?.sector?.id,
  //       mess: fac?.mess?.toLowerCase() === 'yes',
  //       status: fac?.status,
  //     }));

  //     const finalEmpList = empList.filter(
  //       (item) => String(item?.sectorId) === String(sectorId) && item?.mess
  //     );

  //     const resList = finalEmpList.map((item) => ({
  //       empId: item?.empId,
  //       empName: item?.empName,
  //       employeeId: item?.employeeId,
  //       breakfast: 0,
  //       lunch: 0,
  //       dinner: 0,
  //       note: '',
  //     }));

  //     return resList;
  //   } catch (err) {
  //     throw err;
  //   }
  // }
  async mergeEmployees(sectorId) {
    try {
      // const response = await new EmployeeFacilityService().getAll(
      //   sectorId,     // sector
      //   '',           // employee
      //   'approved',   // status
      //   '',           // start
      //   '',           // end
      //   1,            // page
      //   1000          // limit
      // );
      const response = await new EmployeeFacilityService().getAll(
        sectorId,
        "",
        "approved",
        "",
        "",
        1,
        1000
      );

      let facList = [];

      if (Array.isArray(response?.mergedData)) {
        facList = response.mergedData;
      } else if (Array.isArray(response)) {
        facList = response;
      } else if (Array.isArray(response?.data)) {
        facList = response.data;
      } else if (Array.isArray(response?.data?.data)) {
        facList = response.data.data;
      }

      console.log("Employee Facility Array:", facList);
      console.log("Is Array:", Array.isArray(facList));

      const resList = facList
        .filter((fac) => {
          const sameSector = String(fac?.sector?.id) === String(sectorId);

          const isMess = String(fac?.mess || "").toLowerCase() === "yes";

          const isApproved =
            String(fac?.status || "").toLowerCase() === "approved";

          return sameSector && isMess && isApproved;
        })
        .map((fac) => ({
          empId: fac?.employeeIdString,
          empName: fac?.employeeName,
          employeeId: fac?.employeeId,
          breakfast: 0,
          lunch: 0,
          dinner: 0,
          note: "",
        }));

      console.log("Final Employee Meal List:", resList);

      return resList;
    } catch (err) {
      console.error("mergeEmployees ERROR:", err);
      throw err;
    }
  }
  // async mergeGuests(sectorId, mealDate) {
  //   console.log('Calling guests');
  //   try {
  //     const guestList = await new GuestService().getGuestsWithSectorId(
  //       sectorId,
  //       mealDate
  //     );

  //     const finalGuestList = guestList
  //       ?.filter((item) => item?.guestMeal?.toLowerCase() === 'yes')
  //       ?.map((gst) => ({
  //         guestId: gst?.id,
  //         guestName: gst?.guestName,
  //         guestType: gst?.guestType,
  //         breakfast: 0,
  //         lunch: 0,
  //         dinner: 0,
  //         note: '',
  //       }));
  //     return finalGuestList;
  //   } catch (err) {
  //     console.log(err);
  //     throw err;
  //   }
  // }

  // async getAll() {
  //   try {
  //     const url = `${this.baseURL}/api/v1/meal`;
  //     const res = await this.axios.get(url);

  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async mergeGuests(sectorId, mealDate) {
    try {
      const response = await new GuestService().getGuestsWithSectorId(
        sectorId,
        mealDate
      );

      console.log("Guest Full Response:", response);

      let guestList = [];

      if (Array.isArray(response?.mergedData)) {
        guestList = response.mergedData;
      } else if (Array.isArray(response)) {
        guestList = response;
      } else if (Array.isArray(response?.data)) {
        guestList = response.data;
      } else if (Array.isArray(response?.data?.data)) {
        guestList = response.data.data;
      }

      return guestList
        .filter((item) => String(item?.guestMeal || "").toLowerCase() === "yes")
        .map((gst) => ({
          guestId: gst?.id,
          guestName: gst?.guestName,
          guestType: gst?.guestType,
          breakfast: 0,
          lunch: 0,
          dinner: 0,
          note: "",
        }));
    } catch (err) {
      console.error("mergeGuests ERROR:", err);
      throw err;
    }
  }
  async getAll(mealId = "", sectorId = "", status = "", start = "", end = "") {
    try {
      // Modify URL like this
      const url = `${this.baseURL}/api/v1/meal?mealId=${mealId}&sectorId=${sectorId}&status=${status}&startDate=${start}&endDate=${end}`;

      const res = await this.axios.get(url);
      // console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getPaginatedResponse(
    mealId = "",
    sectorId = "",
    status = "",
    start = "",
    end = "",
    page = 1
  ) {
    try {
      const url = `${this.baseURL}/api/v1/meal?mealId=${mealId}&sectorId=${sectorId}&status=${status}&startDate=${start}&endDate=${end}&page=${page}`;

      const res = await this.axios.get(url);
      const { data, totalCount } = res?.data;
      return { data, totalCount };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/meal/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  count(payload = []) {
    const counts = payload.reduce(
      (acc, curr) => {
        acc[0] += Number.parseInt(curr?.breakfast, 10) || 0;
        acc[1] += Number.parseInt(curr?.lunch, 10) || 0;
        acc[2] += Number.parseInt(curr?.dinner, 10) || 0;
        return acc;
      },
      [0, 0, 0]
    );

    return counts;
  }

  async create(
    empPayload = [],
    gstPayload = [],
    otherPayload = [],
    date,
    sectorId
  ) {
    try {
      const [bTotal, lTotal, dTotal] = this.count(empPayload);
      const [guestBTotal, guestLTotal, guestDTotal] = this.count(gstPayload);
      const [a, b, c] = this.count(otherPayload);

      const finalPayload = {
        sectorId,
        bTotal,
        lTotal,
        dTotal,
        guestBTotal,
        guestLTotal,
        guestDTotal,
        mealDetails: empPayload?.length > 0 ? empPayload : null,
        guestMealDetails: gstPayload?.length > 0 ? gstPayload : null,
        otherMealsDetails: otherPayload,
        otherMealsCount: a + b + c,
        note: "",
        mDate: dayjs(date)?.format("YYYY-MM-DD"),
      };

      const url = `${this.baseURL}/api/v1/meal`;
      const res = await this.axios.post(
        url,
        finalPayload,
        this.multipartConfig
      );

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(
    id,
    data,
    empPayload = [],
    gstPayload = [],
    otherPayload = [],
    date
  ) {
    // return;
    try {
      const [bTotal, lTotal, dTotal] = this.count(empPayload);
      const [guestBTotal, guestLTotal, guestDTotal] = this.count(gstPayload);
      const [a, b, c] = this.count(otherPayload);

      const finalPayload = {
        ...data,
        bTotal,
        lTotal,
        dTotal,
        guestBTotal,
        guestLTotal,
        guestDTotal,
        mealDetails: empPayload,
        guestMealDetails: gstPayload,
        otherMealsDetails: otherPayload,
        otherMealsCount: a + b + c,
        mDate: dayjs(date).format("YYYY-MM-DD"),
        note: "",
        _method: "PUT",
      };

      const url = `${this.baseURL}/api/v1/meal/${id}`;
      const res = await this.axios.post(
        url,
        finalPayload,
        this.multipartConfig
      );

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/meal/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v1/mel/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async sectorMealSummary(month, sectorId, config = {}) {
    try {
      // meals-summary?month=2024-04&sectorId=2
      const url = `${this.baseURL}/api/v1/meals-summary?month=${month}&sectorId=${sectorId}`;
      const res = await this.axios.get(url, config);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }
  async sectorMealCostSummary(month, sectorId, config = {}) {
    try {
      const url = `${this.baseURL}/api/v1/meals-summary-cost?month=${month}&sectorId=${sectorId}`;
      const res = await this.axios.get(url, config);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  transformSummaryToArray(summary, month) {
    let start = dayjs(month).startOf("month");
    let end = dayjs(month).endOf("month");

    let headers = [];

    const list = [];

    while (start <= end) {
      const currDate = start.date();
      headers.push(currDate);
      start = start.add(1, "d");
    }

    // Iterate over the summary
    for (let key in summary) {
      let start2 = dayjs(month).startOf("month");
      let end2 = dayjs(month).endOf("month");

      const temp = {
        name: summary[key].empName,
        otherSectorMeals: summary[key].otherSectorMeals,
        outsider: summary[key]?.outsider,
        history: [],
      };

      while (start2 <= end2) {
        const currDate = start2.format("YYYY-MM-DD");
        const payload = summary[key].counts[currDate] || "-";
        temp.history.push(payload);
        start2 = start2.add(1, "d");
      }

      list.push(temp);
    }

    headers.push("T.M");
    headers.push("O.S");

    list.forEach((item) => {
      const total = item?.history?.reduce((prev, curr, i) => {
        if (!isNaN(curr)) {
          return (prev += Number(curr));
        }

        return prev + 0;
      }, 0);

      item.history.push(total);
      item.history.push(item?.otherSectorMeals);
    });

    return {
      headers,
      list,
    };
  }

  async getEmployeeMealTrackRecords(start, end, employeeId, config = {}) {
    const res = await this.axios.get(
      `${this.baseURL}/api/v1/employee-meal-track`,
      { ...config, params: { startDate: start, endDate: end, employeeId } }
    );
    return res?.data?.data || [];
  }

  async getEmployeeMealTrack(start, end, employeeId) {
    try {
      const url = `${this.baseURL}/api/v1/employee-meal-track?startDate=${start}&endDate=${end}&employeeId=${employeeId}`;
      const res = await this.axios.get(url);
      const list = this.groupTrackByDate(res?.data?.data);

      return list;
    } catch (err) {
      throw err;
    }
  }

  groupTrackByDate(trackList) {
    const result = {};
    trackList.forEach((item) => {
      result[item?.date]
        ? result[item?.date]?.push(item)
        : (result[item?.date] = [{ ...item }]);
    });

    const temp = Object.values(result);

    let finRes = [];

    temp.forEach((arr) => {
      let date,
        counts = [];

      arr.forEach((item) => {
        date = item?.date;

        counts.push(`${item?.sectorName}: ${item?.mealCount}`);
      });

      finRes.push({
        date,
        counts,
      });
    });

    return finRes;
  }

  async validateOnLoad(sectorId, date) {
    try {
      const url = `${this.baseURL}/api/v1/meal-val-on-load?sectorId=${sectorId}&mDate=${date}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async getDefaultDate(sectorId) {
    try {
      if (!sectorId) return;

      const url = `${this.baseURL}/api/v1/meal-default-date?sectorId=${sectorId}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async trackBeforeUpdate(from, to, sectorId, employeeId, config = {}) {
    try {
      const url = `${this.baseURL}/api/v1/track-meals-before-update?from=${from}&to=${to}&sectorId=${sectorId}&employeeId=${employeeId}`;

      const res = await this.axios.get(url, config);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateIndividual(payload) {
    try {
      const url = `${this.baseURL}/api/v1/update-meal-individually`;

      const res = await this.axios.post(url, payload);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  //Guest meal view
  async GetGuestMealSummery(payload, config = {}) {
    try {
      const { sectorId, start_date, end_date } = payload;
      const url = `${this.baseURL}/api/v1/guest-meal-sum?${
        sectorId ? `sector_id=${sectorId}&` : ""
      }start_date=${start_date}&end_date=${end_date}`;

      const res = await this.axios.get(url, config);

      return res?.data || {};
    } catch (err) {
      throw err;
    }
  }
}

export default MealService;
