import { useSearchParams } from "react-router-dom";
import NoticeIndex from "./NoticeIndex";
export default function PrintNotices() {
  const [p] = useSearchParams();
  return (
    <NoticeIndex
      initialPrint
      initialFilters={{
        noticeId: p.get("noticeId") || "",
        name: p.get("filterNTitle") || "",
        type: p.get("filterNType") || "",
        department: p.get("department") || "",
        status: p.get("filterStatus") || "",
        start: p.get("start") || "",
        end: p.get("end") || "",
      }}
    />
  );
}
