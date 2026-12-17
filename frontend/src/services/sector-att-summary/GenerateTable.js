import dayjs from "dayjs";

class GenerateTable {
  constructor(map, isTest = false) {
    this.map = map;
    this.isTest = isTest;
  }

  next(x) {
    if (this.isTest) return x + 1;

    // Else
    const currDay = dayjs(x);
    return currDay.add(1, "d").format("YYYY-MM-DD");
  }

  whileCondition(index, end) {
    if (this.isTest) return index <= end;
    // if test is false then compare dates with dayjs and return value

    const indexDay = dayjs(index),
      endDate = dayjs(end);

    const isLess = indexDay.isBefore(endDate, "d");
    const isEqual = indexDay.isSame(endDate, "d");

    return isLess || isEqual;
  }

  countTotal(history = []) {
    let counts = { P: 0, A: 0, H: 0, L: 0 };

    history.forEach((key) => counts[key]++);
    return counts;
  }

  generateTable(startDate, endDate) {
    let result = [];

    for (let empKey in this.map) {
      const empData = this.map[empKey];

      const tempEmpData = {
        empId: empData.empId,
        empName: empData.empName,
        history: [],
      };

      const historyMap = empData.history;

      // Iterate from start date to endDate with index
      let index = startDate;

      while (this.whileCondition(index, endDate)) {
        tempEmpData.history.push(historyMap[index] || "-");

        index = this.next(index);
      }

      const { P, H, L, A } = this.countTotal(tempEmpData.history);
      const counts = [P, A, L, H];

      // merge tempEmpData.history and counts together
      tempEmpData.history = [...tempEmpData.history, ...counts];
      result.push(tempEmpData);
    }

    return result;
  }
}

export default GenerateTable;
