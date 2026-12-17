import companyLogo from "@/assets/images/logo/logo-c.svg";
import { getMonochromeLogo } from "../pdfMonochromeLogo";

export async function buildCompanyPrintHeader() {
  const header = document.createElement("header");
  header.className = "shared-print-letterhead";
  const logo = document.createElement("img");
  logo.src = await getMonochromeLogo(companyLogo).catch(() => companyLogo);
  logo.alt = "Demo Company logo";
  logo.width = 42;
  logo.height = 42;
  const information = document.createElement("div");
  const name = document.createElement("h2");
  name.textContent = "Demo Company";
  information.append(name);
  for (const [label, line, className] of [
    [
      "HEAD OFFICE: ",
      "Demo address line 1, Demo city",
      "shared-print-office",
    ],
    [
      "BRANCH OFFICE: ",
      "Demo address line 2, Demo city",
      "shared-print-feed",
    ],
  ]) {
    const text = document.createElement("p");
    text.className = className;
    const heading = document.createElement("strong");
    heading.textContent = label;
    text.append(heading, document.createTextNode(line));
    information.append(text);
  }
  const balance = document.createElement("span");
  balance.className = "shared-print-letterhead-balance";
  balance.setAttribute("aria-hidden", "true");
  header.append(logo, information, balance);
  return header.outerHTML;
}

export const companyPrintHeaderStyles = `
  .shared-print-letterhead { display: flex; align-items: center; gap: 10pt; width: 100%; margin-bottom: 5pt; padding-bottom: 5pt; border-bottom: 1pt solid black; color: black; font-family: Helvetica, Arial, sans-serif; break-inside: avoid; }
  .shared-print-letterhead img { width: 42pt; height: 42pt; object-fit: contain; flex-shrink: 0; filter: grayscale(1); }
  .shared-print-letterhead > div { flex: 1; text-align: center; }
  .shared-print-letterhead h2 { margin: 0 0 3pt; font-size: 14pt; line-height: 1.3; font-weight: 700; color: black; }
  .shared-print-letterhead p { margin: 0 0 1pt; font-size: 7pt; line-height: 1.3; color: black; }
  .shared-print-letterhead .shared-print-office { font-size: 6.5pt; margin-bottom: 1pt; }
  .shared-print-letterhead-balance { width: 42pt; flex-shrink: 0; }
`;
