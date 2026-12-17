import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import NoticeService from "@/services/NoticeService";
import { noticeName, statusOptions } from "@/pages/notice/noticeFields";
const update = (id, status) => new NoticeService().updateStatus(id, status);
export default function UpdateNoticeStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Notice status update"
      options={statusOptions}
      onUpdate={update}
      recordLabel={noticeName}
    />
  );
}
