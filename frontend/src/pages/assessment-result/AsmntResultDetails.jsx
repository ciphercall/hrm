import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import AssessmentResultService from "@/services/AssessmentResultService";
import { Back, Section, Pdf } from "../bazar/BazarCommon";
import { dateLabel, person } from "../bazar/bazarFields";
import { sectorLabelOf } from "../../utils/sectorDisplay.js";
import { assessmentName, parseDetails, detailKeys } from "./resultFields";
import AssessmentResultMarksTable from "./components/AssessmentResultMarksTable";
import createResultDetailPdfColumns from "./components/resultDetailPdfColumns";
import "./Results.css";
export default function AsmntResultDetails({ initialPrint = false }) {
  const { id } = useParams();
  const [row, setRow] = useState(null),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [print, setPrint] = useState(initialPrint);
  // URL-এর result id বদলালে আগের record সরিয়ে নতুন details fetch করে।
  useEffect(() => {
    let active = true;
    setRow(null);
    setError("");
    new AssessmentResultService()
      .getOne(id)
      .then((data) => {
        if (!data?.id) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load assessment result details.");
      });
    return () => {
      active = false;
    };
  }, [id, retry]);
  // Saved JSON marks table, print columns ও details metadata-তে রূপান্তর করে।
  const rows = parseDetails(row?.details),
    keys = rows.length ? detailKeys(rows) : ["Employee", "Total"],
    fields = row
      ? [
          ["Date", dateLabel(row.date)],
          ["Sector", sectorLabelOf(row.sector)],
          ["Department", row.department?.name],
          ["Assessment", assessmentName(row)],
          ["Frequency", row.weeklyOrMonthly],
          ["Assessed by", person(row.assesedBy)],
          ["Status", row.status],
        ]
      : [];
  // Print/table column config একই parsed question keys থেকে নির্ধারণ করে।
  const pdfColumns = createResultDetailPdfColumns(keys);
  return (
    <div className="employee-details-page assessment-page result-details-page">
      <header className="employee-page-heading">
        <div>
          <h1>ASSESSMENT RESULT DETAILS</h1>
          <p>Review employee marks and assessment approval.</p>
        </div>
        <div className="employee-heading-actions">
          <Back to="/asmnt-results" />
          <Renderer permissions={[permissions.assessmentResult.print]}>
            <button
              type="button"
              className="employee-button"
              disabled={!row}
              onClick={() => setPrint((v) => !v)}
            >
              {print ? "Close Print" : "Print Viewer"}
            </button>
          </Renderer>
          <Renderer permissions={[permissions.assessmentResult.update]}>
            <Link
              className="employee-button primary"
              to={"/asmnt-results-update/" + id}
            >
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {error ? (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={() => setRetry((n) => n + 1)}>
            Retry
          </button>
        </div>
      ) : !row ? (
        <p role="status">Loading details…</p>
      ) : print ? (
        <Pdf
          title={"Assessment Result #" + row.id}
          filename={"assessment-result-" + row.id + ".pdf"}
          data={rows}
          columns={pdfColumns}
          summarySections={[
            {
              title: "Assessment information",
              compact: true,
              inline: true,
              fontSize: 9,
              fields: fields.map(([label, value]) => ({ label, value })),
            },
          ]}
        />
      ) : (
        <>
          <Section title={"Result #" + row.id} fields={fields} />
          <AssessmentResultMarksTable rows={rows} keys={keys} />
        </>
      )}
    </div>
  );
}
