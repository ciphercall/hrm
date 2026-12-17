import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Select from "@/components/ui/Select";
import NoticeService from "@/services/NoticeService";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Textarea from "@/components/ui/Textarea";
import DepartmentService from "@/services/DepartmentService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateNoticeModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [departments, setDepartments] = useState([]);

  // Form state
  const [nTitle, setNoticeTitle] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [nType, setNoticeType] = useState("");
  const [image, setImage] = useState(null);
  const [postDate, setPostDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [content, setContent] = useState("");
  const [crBy, setCrBy] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setNoticeTitle(details.nTitle || "");
      setDepartmentId(details.department?.id || "");
      setNoticeType(details.nType || "");
      setPostDate(details.postDate || "");
      setEndDate(details.endDate || "");
      setContent(details.content || "");
      setCrBy(details.crBy || "");
      setStatus(details.status || "");
    }
  }, [details]);

  // UX state
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  async function onConfirm() {
    setLoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("nTitle", nTitle);
      payload.append("departmentId", departmentId);
      payload.append("nType", nType);
      image ? payload.append("image", image) : null;
      payload.append("postDate", postDate);
      payload.append("endDate", endDate);
      payload.append("content", content);
      payload.append("crBy", crBy);
      payload.append("status", status);
      if (image?.name) {
        payload.append("image", image);
      }

      const svc = new NoticeService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Notice updated successfully";
      setSuccess(msg);
      await onSuccess();
      toast.success(msg);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const depData = await new DepartmentService().getAll();

      const deps = depData?.map((dep) => ({
        label: dep?.name,
        value: dep?.id,
      }));

      setDepartments(deps);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    if (open) {
      onOpen();
      getSupplements();
    }
  }, [open]);

  return (
    <UpdateModal
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Notice"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="flex gap-4">
          <div className="w-1/2">
            <Textinput
              label="Notice Title"
              placeholder="Enter Notice Title"
              type="text"
              value={nTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
              required
            />
            <Textinput
              label="Post Date"
              placeholder="Post Date"
              type="date"
              value={postDate}
              onChange={(e) => setPostDate(e.target.value)}
              required
            />
            <Select
              label="Notice Type"
              placeholder="Select Notice Type"
              options={[
                { label: "Meeting Notices", value: "Meeting Notices" },
                { label: "Leave Notices", value: "Leave Notices" },
                { label: "Performance Notices", value: "Performance Notices" },
                { label: "Termination Notices", value: "Termination Notices" },
                { label: "Promotion Notices", value: "Promotion Notices" },
                { label: "Benefit Notices", value: "Benefit Notices" },
              ]}
              value={nType}
              onChange={(e) => setNoticeType(e.target.value)}
              required
            />
            <Fileinput
              label={image?.name || "Image"}
              selectedFile={image}
              preview
              className="my-4"
              onChange={(e) => setImage(e?.target?.files[0])}
            />
            {!image ? (
              <div className="flex justify-center">
                <img
                  className="w-[150px] h-[150px] object-cover mb-4 mx-4"
                  src={details?.image}
                />
              </div>
            ) : null}
          </div>
          <div className="w-1/2">
            <Select
              label="Department"
              placeholder="Select Department"
              options={departments}
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              required
            />

            <Textinput
              label="End Date"
              placeholder="End Date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
            />
            <Textarea
              label="Content"
              placeholder="Notice Content here"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateNoticeModal;
