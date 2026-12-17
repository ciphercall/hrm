import React, { useState, useEffect } from "react";
import DeshboardService from "@/services/DashboardService";
import Loading from "@/components/Loading";

const BazarDepositSummary = ({}) => {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getter();
  }, []);

  async function getter() {
    setLoading(true);
    try {
      const data = await new DeshboardService().getBazarDepositSummary();
      setList(data);
    } catch (err) {
      console.log(err);
    }
    setLoading(false);
  }

  if (loading) return <>Loading...</>;

  return (
    <div>
      {list?.map((item) => (
        <div>
          {item?.sectorName}: {item?.totalAmount} Tk
        </div>
      ))}
    </div>
  );
};

export default BazarDepositSummary;
