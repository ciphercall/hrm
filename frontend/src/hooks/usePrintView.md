# Print a view

```jsx
import usePrintView from "@/hooks/usePrintView";

function EmployeeDetails() {
  const { printRef, printView, printFrame } = usePrintView({
    title: "Employee details",
  });
  return (
    <>
      <button type="button" onClick={printView}>
        Print
      </button>
      <section ref={printRef}>
        {/* Only this section is printed. */}
        <div data-print-hidden>Actions hidden in print</div>
        <EmployeeInformation />
      </section>
      {printFrame}
    </>
  );
}
```

Existing stylesheets and `@media print` rules are included. Provide optional
`printStyles` for view-specific CSS overrides. The print document defaults to
the light theme and includes the company letterhead with its logo on the left.
Set `companyHeader: false` for a view that already includes a letterhead.
The footer includes Prepared by, Checked by, and Approved by signature lines
with dates. Provide `signatures: ['Label', 'Another label']` to customize them,
or `signatures: []` to omit them. The section stays together when printing.
Printing waits for images and fonts to load. Keep permission checks and data
loading guards in the caller.
The frame is removed after printing or cancelling the print dialog. Mount
`printFrame` outside the referenced section to avoid including it in snapshots.
