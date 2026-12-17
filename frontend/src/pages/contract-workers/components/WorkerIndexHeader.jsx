import React from "react";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";

export default function WorkerIndexHeader() {
  return (
    <header className="circular-page-heading">
      <div>
        <h1>CONTRACTUAL WORKERS</h1>
        <p>Manage worker profiles, contact details and payment terms.</p>
      </div>
      <Renderer permissions={[permissions.contractualWorker.create]}>
        <Link
          className="global-filters-link global-filters-add"
          to="/contract-worker-create"
        >
          <Icon icon="heroicons:plus" />
          Add worker
        </Link>
      </Renderer>
    </header>
  );
}
