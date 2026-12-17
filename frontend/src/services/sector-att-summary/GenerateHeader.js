import dayjs from "dayjs";
import GenerateTable from "./GenerateTable";

class GenerateHeader extends GenerateTable {
  constructor(columns = []) {
    super({}, false);
    this.columns = columns;
  }

  async mapHolidays() {
    try {
    } catch (err) {}
  }

  getHeader(startDate, endDate) {
    let prevMonth, currMonth;

    let pointer = startDate;

    let result = [];

    while (this.whileCondition(pointer, endDate)) {
      result.push(dayjs(pointer).date());

      pointer = this.next(pointer);
    }

    const countsLabels = ["T.P", "T.A", "T.L", "T.H"];
    result = [...result, ...countsLabels];
    return result;
  }
}

export default GenerateHeader;
