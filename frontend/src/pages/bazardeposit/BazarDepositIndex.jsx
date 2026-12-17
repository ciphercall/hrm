import React, { useState } from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import BazarDepositFilters from "./components/BazarDepositFilters";
import BazarDepositPrint from "./components/BazarDepositPrint";
import BazarDepositTable from "./components/BazarDepositTable";
import BazarDepositFormPage from "./BazarDepositFormPage";
import Modal from "@/components/ui/Modal";
import useBazarDeposits from "./hooks/useBazarDeposits";
import { types, defaults } from "./depositFields";
import { statuses } from "../bazar/bazarFields";
import "./BazarDeposit.css";

// Applied filter labels/options PDF summary-তে একইভাবে দেখানোর metadata দেয়।
function depositFields(model) {
  return [
    { key: "bazarDepositId", label: "Deposit ID" },
    { key: "sectorId", label: "Sector", options: model.sectors },
    { key: "departmentId", label: "Department", options: model.departments },
    { key: "depType", label: "Transaction type", options: types },
    { key: "status", label: "Status", options: statuses },
    { key: "startDate", label: "From date" },
    { key: "endDate", label: "To date" },
  ];
}

// Bazar deposit page-এ header, fetch state, filters, retry errors ও report mode যুক্ত করে।
export default function BazarDepositIndex({ initialPrint = false }) {
  const model = useBazarDeposits(initialPrint);
  const fields = depositFields(model);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const openCreate = () => {
    setEditingId(null);
    setFormOpen(true);
  };
  const openEdit = (row) => {
    setEditingId(row.id);
    setFormOpen(true);
  };
  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
  };
  return (
    <div className="employee-list-page bazar-workspace deposit-page">
      <header className="employee-page-heading">
        <div>
          <h1>BAZAR DEPOSITS</h1>
          <p>Review deposits, withdrawals and approvals.</p>
        </div>
        <Renderer permissions={[permissions.bazarDeposit.create]}>
          <button
            type="button"
            className="employee-button primary"
            onClick={openCreate}
          >
            + Add deposit
          </button>
        </Renderer>
      </header>
      <BazarDepositFilters model={model} />
      {(model.error || model.optionError) && (
        <div role="alert" className="employee-error">
          {model.error || model.optionError}
          <button onClick={model.refresh}>Retry</button>
        </div>
      )}
      {model.print ? (
        <BazarDepositPrint model={model} fields={fields} />
      ) : (
        <BazarDepositTable model={model} onEdit={openEdit} />
      )}
      <Modal
        activeModal={formOpen}
        setActiveModal={() => setFormOpen((open) => !open)}
        onClose={closeForm}
        hideTrigger
        centered
        className="max-w-3xl bazar-deposit-modal-panel"
        themeClass="bazar-deposit-modal-header"
        title={editingId ? "Edit bazar deposit" : "Add bazar deposit"}
      >
        <BazarDepositFormPage
          key={editingId || "new"}
          modal
          recordId={editingId}
          onSuccess={() => {
            closeForm();
            model.refresh();
          }}
        />
      </Modal>
    </div>
  );
}
