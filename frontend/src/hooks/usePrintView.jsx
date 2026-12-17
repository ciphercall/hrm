import React, { useRef, useState } from "react";
import {
  buildCompanyPrintHeader,
  companyPrintHeaderStyles,
} from "@/components/ui/print/companyPrintHeader";
import {
  buildPrintSignatures,
  DEFAULT_SIGNATURES,
  printSignatureStyles,
} from "@/components/ui/print/printSignatures";

/** Print any referenced view, using its existing CSS and optional print overrides. */
export default function usePrintView({
  title = "Report",
  printStyles = "",
  companyHeader = true,
  signatures = DEFAULT_SIGNATURES,
} = {}) {
  const printRef = useRef(null);
  const [snapshot, setSnapshot] = useState(null);
  const nextRequest = useRef(0);

  const printView = async () => {
    if (!printRef.current) return;
    const requestId = ++nextRequest.current;
    const content = printRef.current.outerHTML;
    const titleElement = document.createElement("title");
    titleElement.textContent = title;
    const base = document.createElement("base");
    base.href = document.baseURI;
    const styles = Array.from(
      document.querySelectorAll('link[rel="stylesheet"], style')
    )
      .map((element) => element.outerHTML)
      .join("");
    const overrides = document.createElement("style");
    overrides.textContent = `body { margin: 0; background: white; color: black; }
      [data-print-hidden] { display: none !important; }
      ${companyPrintHeaderStyles}
      ${printSignatureStyles}
      ${printStyles}`;
    const letterhead = companyHeader ? await buildCompanyPrintHeader() : "";
    if (nextRequest.current !== requestId || !printRef.current) return;
    setSnapshot({
      id: requestId,
      html: `<!doctype html><html lang="${document.documentElement.lang || "en"}" dir="${document.documentElement.dir || "ltr"}"><head><meta charset="utf-8">${base.outerHTML}${titleElement.outerHTML}${styles}${overrides.outerHTML}</head><body>${letterhead}${content}${buildPrintSignatures(signatures)}</body></html>`,
    });
  };

  const printFrame = snapshot && (
    <iframe
      key={snapshot.id}
      title={`Print ${title}`}
      srcDoc={snapshot.html}
      aria-hidden="true"
      tabIndex={-1}
      style={{
        position: "fixed",
        width: 1,
        height: 1,
        border: 0,
        opacity: 0,
        pointerEvents: "none",
      }}
      onLoad={async (event) => {
        const frameWindow = event.currentTarget.contentWindow;
        await Promise.all(
          Array.from(frameWindow.document.images).map((image) =>
            image.complete
              ? Promise.resolve()
              : new Promise((resolve) => {
                  image.addEventListener("load", resolve, { once: true });
                  image.addEventListener("error", resolve, { once: true });
                })
          )
        );
        await frameWindow.document.fonts.ready;
        if (nextRequest.current !== snapshot.id || !frameWindow.frameElement)
          return;
        frameWindow.addEventListener(
          "afterprint",
          () => {
            setSnapshot((current) =>
              current?.id === snapshot.id ? null : current
            );
          },
          { once: true }
        );
        frameWindow.focus();
        frameWindow.print();
      }}
    />
  );

  return { printRef, printView, printFrame };
}
