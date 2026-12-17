import React, { lazy } from "react";
const InvoicePreviewPage = lazy(
  () => import("@/pages/utility/invoice-preview")
);

const InvoiceEPage = () => {
  return (
    <div>
      <InvoicePreviewPage />
    </div>
  );
};

export default InvoiceEPage;
