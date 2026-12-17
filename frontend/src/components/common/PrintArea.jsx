import { forwardRef } from "react";

const PrintArea = forwardRef(function PrintArea(
  { children, className = "" },
  ref
) {
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
});

export default PrintArea;
