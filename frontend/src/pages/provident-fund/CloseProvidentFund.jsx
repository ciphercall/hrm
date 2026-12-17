import React from "react";
import usePrintView from "@/hooks/usePrintView";
import useFundClosing from "./hooks/useFundClosing";
import FundClosingPage from "./components/FundClosingPage";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./ProvidentFund.css";

// Closing review-এর print view তৈরি করে page model-এর সঙ্গে যুক্ত করে।
export default function CloseProvidentFund() {
  const model = useFundClosing();
  const { printRef, printView, printFrame } = usePrintView({
    title: "Provident Fund Closing Review",
    printStyles:
      ".providentFund-review{display:grid;grid-template-columns:1fr 1fr;gap:12pt}.providentFund-review>div{border:1px solid #bbb;padding:10pt}.providentFund-review dt{font-size:9pt;color:#555}.providentFund-review dd{font-size:12pt;color:#000}.fund-closing-print h2{font-size:16pt;margin-bottom:14pt}",
  });
  return (
    <FundClosingPage
      model={model}
      printRef={printRef}
      printView={printView}
      printFrame={printFrame}
    />
  );
}
