import { useState } from "react";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import Modal from "@/components/ui/Modal";
import TableActionMenu from "@/components/ui/TableActionMenu";
import Renderer from "@/components/ui/authorization/Renderer";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import SMSService from "@/services/SMSService";
import DeleteSMSDialog from "@/components/encaps/sms/DeleteSMSDialog";
import SMSConfigurationModal from "./SMSConfigurationModal";

// প্রতিটি row-এর permission অনুযায়ী view, edit ও delete action চালায়।
function SMSRowActions({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const [details, setDetails] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const loadDetails = async () => {
    try {
      const result = await new SMSService().getOne(row.id);
      setDetails(result || row);
      return result;
    } catch {
      toast.error("Unable to load SMS details.");
      setDetails(row);
      return row;
    }
  };
  const showDetails = async () => {
    await loadDetails();
    setDetailsOpen(true);
  };
  const edit = async () => {
    await loadDetails();
    setEditOpen(true);
  };
  const items = [
    ...(can(permissions.sms.read)
      ? [{ label: "View details", icon: "heroicons:eye", onClick: showDetails }]
      : []),
    ...(can(permissions.sms.update)
      ? [{ label: "Edit", icon: "heroicons:pencil-square", onClick: edit }]
      : []),
    ...(can(permissions.sms.delete)
      ? [
          {
            label: "Delete",
            icon: "heroicons:trash",
            danger: true,
            onClick: () => setDeleteOpen(true),
          },
        ]
      : []),
  ];

  return (
    <>
      <TableActionMenu
        label={`Actions for SMS setting ${row.id}`}
        items={items}
      />
      {can(permissions.sms.update) && (
        <SMSConfigurationModal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          record={details || row}
          onSaved={onSuccess}
        />
      )}
      {can(permissions.sms.delete) && (
        <DeleteSMSDialog
          id={row.id}
          onSuccess={onSuccess}
          name={row.type || "SMS configuration"}
          open={deleteOpen}
          setOpen={setDeleteOpen}
          hideTrigger
        />
      )}
      <Modal
        title="SMS configuration details"
        activeModal={detailsOpen}
        setActiveModal={setDetailsOpen}
        onClose={() => setDetailsOpen(false)}
        hideTrigger
        centered
        className="max-w-3xl sms-config-modal"
        themeClass="sms-config-modal-heading"
      >
        {details && (
          <dl className="sms-detail-grid">
            <div>
              <dt>SMS ID</dt>
              <dd>{details.id ?? "—"}</dd>
            </div>
            <div>
              <dt>Sender ID</dt>
              <dd>{details.senderId || "—"}</dd>
            </div>
            <div>
              <dt>Language</dt>
              <dd>{details.language || "—"}</dd>
            </div>
            <div>
              <dt>Type</dt>
              <dd>{details.type || "—"}</dd>
            </div>
            <div className="sms-detail-wide">
              <dt>API key</dt>
              <dd>{details.apiKey || "—"}</dd>
            </div>
            <div className="sms-detail-wide">
              <dt>URL</dt>
              <dd>{details.url || "—"}</dd>
            </div>
            <div>
              <dt>Header text (English)</dt>
              <dd>{details.headerTxtEn || "—"}</dd>
            </div>
            <div>
              <dt>Header text (Bangla)</dt>
              <dd>{details.headerTxtBn || "—"}</dd>
            </div>
            <div>
              <dt>Footer text (English)</dt>
              <dd>{details.footerTxtEn || "—"}</dd>
            </div>
            <div>
              <dt>Footer text (Bangla)</dt>
              <dd>{details.footerTxtBn || "—"}</dd>
            </div>
          </dl>
        )}
      </Modal>
    </>
  );
}

export default SMSRowActions;
