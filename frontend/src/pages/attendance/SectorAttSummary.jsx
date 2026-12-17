import SectorAttendanceErrors from "./SectorAttSummary/components/SectorAttendanceErrors";
import SectorAttendanceFilters from "./SectorAttSummary/components/SectorAttendanceFilters";
import SectorAttendanceLegend from "./SectorAttSummary/components/SectorAttendanceLegend";
import SectorAttendanceResults from "./SectorAttSummary/components/SectorAttendanceResults";
import { sectorSummaryContent } from "./SectorAttSummary/config/sectorSummaryContent";
import useSectorAttendanceSummary from "./SectorAttSummary/hooks/useSectorAttendanceSummary";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./css/AttendanceMarks.css";
import "./css/SectorAttSummary.css";

/** Sector attendance summary পেজের filter, legend এবং report view সাজায়। */
export default function SectorAttSummary({ initialPrint = false }) {
  const page = useSectorAttendanceSummary(initialPrint);

  return (
    <div className="circular-workspace employee-workspace sector-summary-page">
      <header className="circular-page-heading">
        <div>
          <h1>{sectorSummaryContent.title}</h1>
          <p>{sectorSummaryContent.description}</p>
        </div>
      </header>
      <SectorAttendanceFilters
        fields={page.fields}
        loading={page.loading}
        csv={page.csv}
        print={page.print}
        canPrint={Boolean(page.report.filters)}
        onSearch={page.search}
        onRefresh={page.refresh}
        onReset={page.reset}
        onTogglePrint={() => page.setPrint((current) => !current)}
      />
      <SectorAttendanceErrors
        choicesError={page.choicesError}
        error={page.error}
        query={page.query}
        loading={page.loading}
        onRetryChoices={page.retryChoices}
        onRetryAttendance={page.refresh}
      />
      <SectorAttendanceLegend />
      <SectorAttendanceResults
        report={page.report}
        dates={page.dates}
        pdfColumns={page.pdfColumns}
        print={page.print}
        loading={page.loading}
        totals={page.totals}
        reportTitle={page.reportTitle}
      />
    </div>
  );
}
