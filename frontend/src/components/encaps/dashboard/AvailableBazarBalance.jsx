import React, { useState, useEffect } from "react";
import DeshboardService from "@/services/DashboardService";
import Loading from "@/components/Loading";

const AvailableBazarBalance = ({}) => {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getter();
  }, []);

  async function getter() {
    setLoading(true);
    try {
      const data = await new DeshboardService().getBazarDepositBalance();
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
        <div className="text-sm">
          {item?.sectorName}: {item?.balance} Tk
        </div>
      ))}
    </div>
  );
};

export default AvailableBazarBalance;
