import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import NoticeService from "@/services/NoticeService";
import { noticePayload } from "../noticeFields";

// Form validation ও create/update submit-এর নিয়ম আলাদা hook-এ রাখে।
export default function useNoticeFormSubmit({
  id,
  edit,
  loaded,
  form,
  image,
  setError,
  setErrors,
  setSaving,
}) {
  const running = useRef(false);
  const navigate = useNavigate();

  // Notice-এর আবশ্যক তথ্য ও schedule সঠিক কি না যাচাই করে।
  function validate() {
    if (!form.nTitle.trim() || !form.nType || !form.departmentId) {
      setError("Enter a notice title, type and department.");
      return false;
    }
    if (!form.postDate || !form.endDate || form.postDate > form.endDate) {
      setError("End date must be on or after Post date.");
      return false;
    }
    return true;
  }

  // Duplicate submit ঠেকায় এবং form validate করে record save করে।
  async function submit(event) {
    event.preventDefault();
    if (running.current || !loaded) return;
    if (!validate()) return;
    running.current = true;
    setSaving(true);
    setError("");
    setErrors({});
    try {
      const service = new NoticeService();
      const payload = noticePayload(form, edit, image);
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(
        edit ? "Notice updated successfully" : "Notice created successfully"
      );
      navigate("/notice");
    } catch (err) {
      const validation = err?.response?.data?.errors || {};
      setErrors(validation);
      setError(
        err?.response?.data?.message ||
          "Unable to save the notice. Please retry."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }

  return submit;
}
