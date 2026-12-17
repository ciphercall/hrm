import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ContractualWorkerService from "@/services/ContractualWorkerService";
import LetterHead from "@/components/encaps/print/LetterHead";
import ContractWorkerProfile from "./components/ContractWorkerProfile";
import "@/pages/employees/css/Employees.css";
import "./Contractual.css";

export default function PrintContractWorkerDetails() {
  const { id } = useParams();
  const [worker, setWorker] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    new ContractualWorkerService()
      .getOne(id)
      .then((data) => {
        if (!data) throw new Error("Worker record not found");
        if (active) setWorker(data);
      })
      .catch(() => {
        if (active) setError("Unable to load worker details.");
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <main className="employee-details-page contractual-page contract-worker-details-page contract-worker-print-page">
      <div className="employee-heading-actions contract-worker-print-actions" data-print-hidden>
        <Link className="employee-button back-arrow-button" to={`/contract-worker-details/${id}`}>
          Back to worker details
        </Link>
        <button className="employee-button" onClick={() => window.print()} disabled={!worker}>
          Print
        </button>
      </div>
      {error ? <p role="alert" className="employee-error">{error}</p> : worker ? (
        <>
          <LetterHead />
          <ContractWorkerProfile worker={worker} />
        </>
      ) : <p role="status">Loading worker report…</p>}
    </main>
  );
}
