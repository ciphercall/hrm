import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import ContractualWorkerService from "@/services/ContractualWorkerService";
import usePrintView from "@/hooks/usePrintView";
import WorkerTrack from "@/components/encaps/contractual-workers/WorkerTrack";
import ContractWorkerProfile from "./components/ContractWorkerProfile";
import "@/components/ui/BackButton.css";
import "@/pages/employees/css/Employees.css";
import "./Contractual.css";

export default function ContractWorkerDetails() {
  const { id } = useParams();
  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: worker ? `Contract worker · ${worker.name || worker.conWorkerId}` : "Contract worker details",
    printStyles: ".employee-detail-section { break-inside: avoid; } .employee-profile { break-inside: avoid; } @page { size: A4 portrait; margin: 8mm; }",
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new ContractualWorkerService()
      .getOne(id)
      .then((data) => {
        if (!data) throw new Error("Worker record not found");
        if (active) setWorker(data);
      })
      .catch(() => {
        if (active) setError("Unable to load worker details. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);

  return (
    <div className="employee-details-page contractual-page contract-worker-details-page">
      <header className="employee-page-heading">
        <div>
          <span className="employee-eyebrow">CONTRACTUAL WORKERS</span>
          <h1>Worker details</h1>
          <p>Worker profile, payment terms and approval information.</p>
        </div>
        <div className="employee-heading-actions" data-print-hidden>
          <Link className="employee-button back-arrow-button" to="/contractual-workers">
            <Icon icon="heroicons:arrow-left" /> Back
          </Link>
          <Renderer permissions={[permissions.contractualWorker.update]}>
            <Link className="employee-button primary" to={`/contract-worker-edit/${id}`}>
              <Icon icon="heroicons:pencil-square" /> Edit
            </Link>
          </Renderer>
          <Renderer permissions={[permissions.contractualWorker.print]}>
            <button className="employee-button" onClick={printView} disabled={!worker || loading}>
              <Icon icon="heroicons:printer" /> Print
            </button>
          </Renderer>
        </div>
      </header>

      {loading ? (
        <div className="employee-form-skeleton" role="status">
          Loading worker details…
          {Array.from({ length: 5 }, (_, index) => <span key={index} />)}
        </div>
      ) : error ? (
        <div role="alert" className="employee-error">
          {error}
          <button onClick={() => setRetry((current) => current + 1)}>Retry</button>
        </div>
      ) : worker ? (
        <>
          <div ref={printRef} className="contract-worker-print-view">
            <ContractWorkerProfile worker={worker} />
          </div>
          <section className="contract-worker-history" data-print-hidden>
            <WorkerTrack workerId={worker.id} />
          </section>
        </>
      ) : null}
      {printFrame}
    </div>
  );
}
