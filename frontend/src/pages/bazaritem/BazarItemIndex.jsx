import React, { useState } from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Modal from "@/components/ui/Modal";
import BazarItemFilters from "./components/BazarItemFilters";
import BazarItemPrint from "./components/BazarItemPrint";
import BazarItemTable from "./components/BazarItemTable";
import BazarItemFormPage from "./BazarItemFormPage";
import useBazarItems from "./hooks/useBazarItems";
import "../bazar/Bazar.css";
import "./BazarItem.css";

// Bazar item page-এ header, filters, errors, and selected report view যুক্ত করে।
export default function BazarItemIndex() {
  const model = useBazarItems();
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
    <div className="employee-list-page bazar-workspace bazar-items-page">
      <header className="employee-page-heading">
        <div>
          <h1>BAZAR ITEMS</h1>
          <p>Manage purchase items and their units.</p>
        </div>
        <Renderer permissions={[permissions.bazarItem.create]}>
          <button
            type="button"
            className="employee-button primary"
            onClick={openCreate}
          >
            + Add item
          </button>
        </Renderer>
      </header>
      <BazarItemFilters model={model} />
      {model.error && (
        <div role="alert" className="employee-error">
          {model.error}
          <button onClick={model.refresh}>Retry</button>
        </div>
      )}
      {model.print ? (
        <BazarItemPrint model={model} />
      ) : (
        <BazarItemTable model={model} onEdit={openEdit} />
      )}
      <Modal
        activeModal={formOpen}
        setActiveModal={() => setFormOpen((open) => !open)}
        onClose={closeForm}
        hideTrigger
        centered
        className="max-w-2xl bazar-item-modal-panel"
        themeClass="bazar-item-modal-header"
        title={editingId ? "Edit bazar item" : "Add bazar item"}
      >
        <BazarItemFormPage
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
