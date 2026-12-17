import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
import Signature from "@/components/ui/Signature";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import BonusService from "@/services/BonusService";

const PrintBonusAdd = () => {
  const [searchParams] = useSearchParams();
  const [trackList, setTrackList] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {}, [searchParams]);

  return (
    <div>
      <LetterHead />
      <div className="flex print:hidden gap-4">
        <Button
          onClick={() => window.print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="bg-success-600 btn-sm"
          textColor="text-black"
        />
        <Link to="/bonus">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="bg-primary-600 btn-sm"
            textColor="text-black"
          />
        </Link>
      </div>
      <br />
      <h4>Employee Bonus Print</h4>
      <br />

      <div className="grid grid-cols-3 gap-6">
        <div>
          <Signature name="Prepared By" />
        </div>
        <div>
          <Signature name="Authorized By" />
        </div>
        <div>
          <Signature name="Approved By" />
        </div>
      </div>
    </div>
  );
};

export default PrintBonusAdd;
