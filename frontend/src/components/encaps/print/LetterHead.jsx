import GenericLetterHead from "@/components/ui/print/GenericLetterHead";
import logo from "@/assets/images/logo/logo-c.svg";

import React from "react";

const LetterHead = () => {
  return (
    <div>
      {/* Inline CSS for Print-Specific Black Text */}
      <style>
        {`
          /* Ensure text is black in print mode */
          @media print {
            .full-black-text {
              color: black !important;
            }
          }
        `}
      </style>

      <GenericLetterHead
        logo={logo}
        name={
          <span className="full-black-text">
            Demo Company
          </span>
        }
        line1={
          <span className="full-black-text">
            HEAD OFFICE: Demo address line 1, Demo city
          </span>
        }
        line2={
          <span className="full-black-text">
            BRANCH OFFICE: Demo address line 2, Demo city
          </span>
        }
      />
    </div>
  );
};

export default LetterHead;
