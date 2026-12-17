import React, { useState } from "react";
import WorkerActivityModal from "./WorkerActivityModal";

const WorkerActivity = ({ worker, children }) => {
  const [showModal, setShowModal] = useState(false);

  return (
    <WorkerActivityModal
      title="Worker Activity"
      label={worker}
      className="worker-activity-modal max-w-3xl"
      themeClass="bg-primary-500"
      centered
      scrollContent
      activeModal={showModal}
      setActiveModal={() => setShowModal(true)}
      onClose={() => setShowModal(false)}
      labelClass={"cursor-pointer"}
    >
      {children}
    </WorkerActivityModal>
  );
};

export default WorkerActivity;
