import React, { useLayoutEffect, useRef, useState } from "react";
import Modal from "@/components/ui/Modal";
import Renderer from "@/components/ui/authorization/Renderer";
import ImagePreview from "@/components/ui/ImagePreview";
import fallbackImage from "@/assets/images/avatar/no-image.svg";
import permissions from "@/constant/permissions";
import NoticeActionMenu from "@/components/encaps/notices/NoticeActionMenu";
import UpdateNoticeStatus from "@/components/encaps/notices/UpdateNoticeStatus";
import { noticeName, departmentName, value, dateLabel } from "../noticeFields";

function NoticeContentCell({ row }) {
  const previewRef = useRef(null);
  const [overflow, setOverflow] = useState(false);
  const [open, setOpen] = useState(false);
  const content = value(row.content);
  useLayoutEffect(() => {
    const preview = previewRef.current;
    const measure = () =>
      setOverflow(preview.scrollWidth > preview.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(preview);
    return () => observer.disconnect();
  }, [content]);
  return (
    <div className="notice-content-preview">
      <span ref={previewRef} className="notice-content-text">
        {content}
      </span>
      {overflow && (
        <button
          type="button"
          className="notice-content-more"
          onClick={() => setOpen(true)}
          aria-label={`Read full content of ${noticeName(row)}`}
        >
          More
        </button>
      )}
      <Modal
        activeModal={open}
        onClose={() => setOpen(false)}
        setActiveModal={setOpen}
        hideTrigger
        title={noticeName(row)}
        centered
        className="max-w-2xl"
      >
        <div className="notice-content-full">{content}</div>
      </Modal>
    </div>
  );
}

// Table-এর display ও sorting rules আলাদা রাখে; status/action callbacks parent থেকেই আসে।
export default function createNoticeIndexColumns(refresh) {
  return [
    {
      name: "Notice",
      width: "20%",
      sortable: true,
      selector: noticeName,
      cell: (row) => (
        <div className="notice-title-cell">
          <ImagePreview
            src={row.image}
            fallback={fallbackImage}
            className="notice-thumbnail"
            label={noticeName(row)}
          />
          <div className="employee-cell">
            <strong>{noticeName(row)}</strong>
            <small>{value(row.noticeId)}</small>
          </div>
        </div>
      ),
    },
    {
      name: "Type & Department",
      width: "17%",
      sortable: true,
      selector: (row) => row.nType,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.nType)}</strong>
          <small>{departmentName(row)}</small>
        </div>
      ),
    },
    {
      name: "Schedule",
      width: "16%",
      sortable: true,
      selector: (row) => row.postDate,
      cell: (row) => (
        <div className="employee-cell">
          <strong>Posted {dateLabel(row.postDate)}</strong>
          <small>Ends {dateLabel(row.endDate)}</small>
        </div>
      ),
    },
    {
      name: "Content",
      width: "25%",
      sortable: true,
      selector: (row) => row.content,
      cell: (row) => <NoticeContentCell row={row} />,
    },
    {
      name: "Created by",
      width: "10%",
      sortable: true,
      selector: (row) => row.crBy,
      cell: (row) => <div className="employee-cell">{value(row.crBy)}</div>,
    },
    {
      name: "Status",
      width: "8%",
      cell: (row) => (
        <div
          className="global-table-status"
          data-status={String(row.status).toLowerCase()}
        >
          <Renderer
            permissions={[permissions.notice.approved]}
            status={row.status}
          >
            <UpdateNoticeStatus
              details={row}
              label={row.status}
              onSuccess={refresh}
            />
          </Renderer>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "4%",
      cell: (row) => <NoticeActionMenu row={row} onSuccess={refresh} />,
    },
  ];
}
