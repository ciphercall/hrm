export const DEFAULT_SIGNATURES = ["Prepared by", "Checked by", "Approved by"];

export function buildPrintSignatures(labels = DEFAULT_SIGNATURES) {
  if (!labels.length) return "";
  const section = document.createElement("section");
  section.className = "shared-print-signatures";
  section.setAttribute("aria-label", "Signatures");
  for (const label of labels) {
    const column = document.createElement("div");
    const name = document.createElement("p");
    name.textContent = label;
    const date = document.createElement("span");
    date.textContent = "Date: __________________";
    column.append(name, date);
    section.append(column);
  }
  return section.outerHTML;
}

export const printSignatureStyles = `
  .shared-print-signatures { display: flex; justify-content: space-between; gap: 24pt; margin-top: 40pt; padding: 0 12pt; break-inside: avoid; page-break-inside: avoid; font-family: Helvetica, Arial, sans-serif; color: black; }
  .shared-print-signatures > div { flex: 1; max-width: 25%; text-align: center; }
  .shared-print-signatures p { border-top: .7pt solid black; padding-top: 7pt; margin: 0 0 6pt; font-size: 10pt; font-weight: 700; color: black; }
  .shared-print-signatures span { font-size: 8pt; color: black; }
`;
