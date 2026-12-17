import dayjs from "dayjs";
import isBetween from "dayjs/plugin/isBetween";
import HolidayService from "./HolidayService";
import ServiceBase from "./ServiceBase";
import SectorService from "./SectorService";

class AttendanceService extends ServiceBase {
  // This is for loading attendance with shiftId, sectorId and date
  async mergeForUpdate(id) {
    // May not need it
    try {
      // Get the row
      const row = await this.getOne(id);
      // Get attendance data
      const attendance = row?.attendance;

      // Merge and return
    } catch (err) {
      throw err;
    }
  }

  async mergeForCreate(date, shiftId, sectorId) {
    // Merge and return
    // Arr[] { empId, empName, inTime, outTime, overTime, attendanceType, meitation, leaveType, status }
    try {
      const empData = await this.getEmployeeData(date, sectorId, shiftId);
      const finalEmpData = this.processEmpData(empData);
      const attData = await this.getAttendanceData(date, sectorId, shiftId);
      // Merge part
      const isHoliday = await this.isDateHoliday(date, sectorId);
      const mergedData = this.merge(finalEmpData, attData, isHoliday);
      return mergedData;
    } catch (err) {
      throw err;
    }
  }

  merge(finalEmpData = [], attData = [], isHoliday = false) {
    // Join attData on empData
    const mergedData = finalEmpData?.map((emp) => {
      const searchRes = attData?.find(
        (att) => emp?.empId?.toString() === att?.empId?.toString()
      );

      if (searchRes) {
        // Merge and return
        const {
          attendanceType,
          inTime,
          outTime,
          overTime,
          meditation,
          leaveTypeId,
        } = searchRes;

        const result = {
          ...emp,
          attendanceType: this.getAttendanceType(
            attendanceType,
            isHoliday,
            emp?.isOnLeave
          ),
          inTime,
          outTime,
          overTime,
          meditation,
          leaveTypeId: leaveTypeId || emp?.leaveTypeId || "",
        };

        return result;
      } else {
        // Construct empty object and return
        return {
          attendanceType: this.getAttendanceType("", isHoliday, emp?.isOnLeave),
          inTime: "",
          outTime: "",
          overTime: "",
          meditation: "",
          leaveTypeId: emp?.leaveTypeId || "",
          empId: emp?.empId,
          employeeId: emp?.employeeId,
          empName: emp?.empName,
        };
      }
    });

    return mergedData;
  }

  processEmpData(empData = []) {
    // Remove duplicates based on employeeId
    // Use the reduce method to filter out duplicates
    const uniqueEmpData = empData.reduce((accumulator, current) => {
      if (!accumulator.some((emp) => emp.employeeId === current.employeeId)) {
        accumulator.push(current);
      }
      return accumulator;
    }, []);

    // filter based on status active || inactive, take only active
    const activeUniqueEmpData = uniqueEmpData?.filter(
      (fac) =>
        fac?.status?.toLowerCase() === "approved" &&
        fac?.employee?.status?.toLowerCase() === "approved"
    );

    // Restructure the employee object
    const finalEmpData = activeUniqueEmpData?.map((facility) => ({
      empId: facility?.employee?.emp_id,
      employeeId: facility?.employee?.id,
      sectorId: facility?.sectorId,
      shiftId: facility?.shiftId,
      empName: `${facility?.employee?.first_name} ${facility?.employee?.last_name}`,
      isOnLeave: facility?.employee?.leave?.length > 0,
      leaveTypeId:
        facility?.employee?.leave?.length > 0
          ? facility?.employee?.leave[0]?.leaveTypeId
          : "",
    }));

    return finalEmpData;
  }

  getAttendanceType(attendanceType, isHoliday, onLeave) {
    if (attendanceType) return attendanceType;
    else if (isHoliday) return "Holiday";
    else if (!attendanceType && onLeave) return "Leave";
    else return "Present";
  }

  async isDateHoliday(date = dayjs(), sectorId) {
    dayjs.extend(isBetween);

    try {
      const sector = await new SectorService().getOne(sectorId);
      const isFarm = !!Number(sector?.isFarm);
      if (isFarm) return false;

      const holidays = await new HolidayService().getAll();
      const today = dayjs(date);

      let isHoliday = false;

      for (let index = 0; index < holidays.length; index++) {
        const day = holidays[index];

        const startDate = dayjs(day?.startDate),
          endDate = dayjs(day?.endDate);

        const between = today.isBetween(startDate, endDate, "date");
        const stSame = today.isSame(startDate, "date");
        const endSame = today.isSame(endDate, "date");

        if (between || stSame || endSame) {
          isHoliday = true;
          break;
        }
      }

      return isHoliday;
    } catch (err) {
      throw err;
    }
  }

  async getEmployeeData(date, sectorId, shiftId) {
    try {
      const url = `${this.baseURL}/api/v1/getEmpSectorIdShiftId?shiftId=${shiftId}&sectorId=${sectorId}&date=${date}`;

      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getAttendanceData(date, sectorId, shiftId) {
    try {
      const url = `${this.baseURL}/api/v1/attendance?date=${date}&sectorId=${sectorId}&shiftId=${shiftId}`;
      const res = await this.axios.get(url);

      // Additional filtering logic
      const targetArr = res?.data?.data?.filter(
        (item) =>
          item?.sectorId?.toString() === sectorId?.toString() &&
          item?.shiftId?.toString() === shiftId?.toString() &&
          dayjs(item?.date).format("YYYY-MM-DD") ===
            dayjs(date).format("YYYY-MM-DD")
      );

      const data = targetArr?.length > 0 ? targetArr[0]?.attendance : [];
      const parsedData = this.parseAttendanceJSON(data);
      return parsedData;
    } catch (err) {
      throw err;
    }
  }

  async getBatchFor(date, sectorId, shiftId, config = {}) {
    const res = await this.axios.get(`${this.baseURL}/api/v1/attendance`, {
      ...config,
      params: { startDate: date, endDate: date, sectorId, shiftId, page: 1 },
    });

    const list = Array.isArray(res?.data?.data)
      ? res.data.data
      : res?.data?.data?.data || [];

    const target = list.find(
      (item) =>
        String(item?.sectorId ?? item?.sector?.id ?? "") === String(sectorId) &&
        String(item?.shiftId ?? item?.shift?.id ?? "") === String(shiftId) &&
        dayjs(item?.date).format("YYYY-MM-DD") ===
          dayjs(date).format("YYYY-MM-DD")
    );

    if (!target) return null;

    return {
      ...target,
      attendance: this.parseAttendanceJSON(target?.attendance),
    };
  }

  parseAttendanceJSON(attendance = []) {
    const result = attendance?.map((item) => ({
      ...item,
      meditation: item?.meditation,
    }));

    return result;
  }

  async create(payload = [], date, sectorId, shiftId) {
    try {
      const attendance = payload?.map((item) => ({
        empId: item?.empId,
        employeeId: item?.employeeId,
        empName: item?.empName,
        inTime: item?.inTime || "",
        outTime: item?.outTime || "",
        overTime: item?.overTime || "",
        attendanceType: item?.attendanceType || "",
        leaveTypeId: item?.leaveTypeId || "",
        meditation: item?.meditation || false,
      }));

      const finalPayload = {
        date,
        sectorId,
        shiftId,
        attendance,
        absentCount: attendance?.reduce(
          (acc, curr) =>
            curr?.attendanceType?.toLowerCase() === "absent"
              ? acc + 1
              : acc + 0,
          0
        ),
        presentCount: attendance?.reduce(
          (acc, curr) =>
            curr?.attendanceType?.toLowerCase() === "present"
              ? acc + 1
              : acc + 0,
          0
        ),
        leaveCount: attendance?.reduce(
          (acc, curr) =>
            curr?.attendanceType?.toLowerCase() === "leave" ? acc + 1 : acc + 0,
          0
        ),
        holidayCount: attendance?.reduce(
          (acc, curr) =>
            curr?.attendanceType?.toLowerCase() === "holiday"
              ? acc + 1
              : acc + 0,
          0
        ),
      };

      const url = `${this.baseURL}/api/v1/attendance`;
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

  async upsert(date, sectorId, shiftId, payload = []) {
    const attendance = payload?.map((item) => ({
      empId: item?.empId,
      employeeId: item?.employeeId,
      empName: item?.empName,
      inTime: item?.inTime || "",
      outTime: item?.outTime || "",
      overTime: item?.overTime || "",
      attendanceType: item?.attendanceType || "",
      leaveTypeId: item?.leaveTypeId || "",
      meditation: item?.meditation || false,
    }));

    const countOf = (type) =>
      attendance?.reduce(
        (acc, curr) =>
          curr?.attendanceType?.toLowerCase() === type ? acc + 1 : acc + 0,
        0
      );

    const finalPayload = {
      date,
      sectorId,
      shiftId,
      attendance,
      absentCount: countOf("absent"),
      presentCount: countOf("present"),
      leaveCount: countOf("leave"),
      holidayCount: countOf("holiday"),
    };

    try {
      const url = `${this.baseURL}/api/v1/attendance`;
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

  async update(id, original, attendance) {
    const payload = {
      ...original,
      sectorId: original?.sector?.id ?? original?.sectorId,
      shiftId: original?.shift?.id ?? original?.shiftId,
      attendance,
      _method: "PUT",
    };

    try {
      const finalPayload = {
        ...payload,
        absentCount: attendance?.reduce(
          (acc, curr) =>
            curr?.attendanceType?.toLowerCase() === "absent"
              ? acc + 1
              : acc + 0,
          0
        ),
        presentCount: attendance?.reduce(
          (acc, curr) =>
            curr?.attendanceType?.toLowerCase() === "present"
              ? acc + 1
              : acc + 0,
          0
        ),
        leaveCount: attendance?.reduce(
          (acc, curr) =>
            curr?.attendanceType?.toLowerCase() === "leave" ? acc + 1 : acc + 0,
          0
        ),
        holidayCount: attendance?.reduce(
          (acc, curr) =>
            curr?.attendanceType?.toLowerCase() === "holiday"
              ? acc + 1
              : acc + 0,
          0
        ),
      };

      const url = `${this.baseURL}/api/v1/attendance/${id}`;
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

  async getList(
    startDate = "",
    endDate = "",
    shiftId = "",
    sectorId = "",
    page = 1
  ) {
    try {
      const url = `${this.baseURL}/api/v1/attendance?startDate=${startDate}&endDate=${endDate}&shiftId=${shiftId}&sectorId=${sectorId}&page=${page}`;

      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getPaginatedResponse(
    startDate = "",
    endDate = "",
    shiftId = "",
    sectorId = "",
    page = 1,
    limit = 30,
    config = {}
  ) {
    const res = await this.axios.get(`${this.baseURL}/api/v1/attendance`, {
      ...config,
      params: { startDate, endDate, shiftId, sectorId, page, limit },
    });
    const body = res?.data || {};
    const data = Array.isArray(body.data) ? body.data : body.data?.data || [];
    return {
      data,
      totalCount: Number(
        body.meta?.total ??
          body.data?.total ??
          body.totalCount ??
          body.total ??
          data.length
      ),
    };
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v1/attendance/${id}`;
      const res = await this.axios.get(url);
      const candidateResult = res?.data?.data;

      const finalResult = {
        ...candidateResult,
        attendance: this.parseAttendanceJSON(candidateResult?.attendance),
      };

      return finalResult;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v1/attendance/${id}`;
      const res = await this.axios.delete(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const url = `${this.baseURL}/api/v1/attendance/status/update/${id}`;

      const payload = { status };
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async validateOnLoad(sectorId, shiftId, date) {
    try {
      if (!sectorId || !shiftId || !date)
        throw new Error("Please select sector and date!");
      const url = `${this.baseURL}/api/v1/att-val-on-load?sectorId=${sectorId}&date=${date}&shiftId=${shiftId}`;
      const res = await this.axios.get(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getDefaultDate(sectorId, shiftId) {
    try {
      if (!shiftId || !sectorId) return;

      const url = `${this.baseURL}/api/v1/attendance-default-date?sectorId=${sectorId}&shiftId=${shiftId}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async getEmployeeTrack(sectorId, employeeId, from, to, config = {}) {
    try {
      const url = `${this.baseURL}/api/v1/employee-track-attendance`;
      const res = await this.axios.get(url, {
        ...config,
        params: { from, to, employeeId, sectorId },
      });
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateIndividualAttendance(payload) {
    try {
      const url = `${this.baseURL}/api/v1/update-employee-attendance`;
      const res = await this.axios.post(url, payload);

      return res?.data?.message;
    } catch (err) {
      throw err;
    }
  }

  async getAttSummery(payload, config = {}) {
    try {
      const { employeeId, start_date, end_date } = payload;
      const url = `${this.baseURL}/api/v1/attendance-summary`;
      const res = await this.axios.get(url, {
        ...config,
        params: {
          ...(employeeId ? { employee_id: employeeId } : {}),
          start_date,
          end_date,
        },
      });
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  //AllAttendanceSummary
  async getAllAttendanceSummary(params = {}, config = {}) {
    try {
      const query = {
        // required
        start_date: params?.start_date,
        end_date: params?.end_date,

        // optional
        page: params?.page ?? 1,
        limit: params?.limit ?? 100,
        search: params?.search ?? undefined,

        sector_id: params?.sector_id ?? undefined,
        department_id: params?.department_id ?? undefined,
        designation_id: params?.designation_id ?? undefined,
        facility_type: params?.facility_type ?? undefined,

        // absent deduction
        absent_deduction: params?.absent_deduction ?? undefined,

        include_records:
          params?.include_records === true || params?.include_records === 1
            ? 1
            : params?.include_records === false || params?.include_records === 0
              ? 0
              : undefined,

        weekend_days: params?.weekend_days ?? undefined, // e.g. "5,6"

        count_unpaid_in_spent:
          params?.count_unpaid_in_spent === true ||
          params?.count_unpaid_in_spent === 1
            ? 1
            : params?.count_unpaid_in_spent === false ||
                params?.count_unpaid_in_spent === 0
              ? 0
              : undefined,

        attendance_scope: params?.attendance_scope ?? undefined,
      };

      Object.keys(query).forEach((k) => {
        if (query[k] === undefined || query[k] === null || query[k] === "") {
          delete query[k];
        }
      });

      const url = `${this.baseURL}/api/v1/total-attendance-summary`;
      const res = await this.axios.get(url, { ...config, params: query });

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async syncTLeaveFromAttendance(params = {}) {
    try {
      const payload = {
        start_date: params?.start_date,
        end_date: params?.end_date,

        sector_id: params?.sector_id ?? undefined,
        department_id: params?.department_id ?? undefined,
        designation_id: params?.designation_id ?? undefined,
        facility_type: params?.facility_type ?? undefined,

        weekend_days: params?.weekend_days ?? undefined,

        count_unpaid_in_spent:
          params?.count_unpaid_in_spent === true ||
          params?.count_unpaid_in_spent === 1
            ? 1
            : params?.count_unpaid_in_spent === false ||
                params?.count_unpaid_in_spent === 0
              ? 0
              : undefined,

        attendance_scope: params?.attendance_scope ?? undefined,
      };

      Object.keys(payload).forEach((k) => {
        if (
          payload[k] === undefined ||
          payload[k] === null ||
          payload[k] === ""
        ) {
          delete payload[k];
        }
      });

      const url = `${this.baseURL}/api/v1/employee-facilities/sync-tleave-from-attendance`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default AttendanceService;
