import React from "react";

import PrintAssessmentQuestionWiseReport from "../kpi-assessment/PrintAssessmentQuestionWiseReport";
const PrintPerformanceQuestionWiseReport = () => {
  return (
    <PrintAssessmentQuestionWiseReport
      reportType="performance"
      title="Performance Question Wise Assessment Report"
      backPath="/performance-wise-report"
    />
  );
};

export default PrintPerformanceQuestionWiseReport;
