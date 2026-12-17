import Icon from "@/components/ui/Icon";
import { Link } from "react-router-dom";

// Required-field ইঙ্গিত, cancel ও saving state-সহ submit action দেখায়।
export default function UserFormFooter({
  loading,
  saving,
  editing,
  loadError,
}) {
  return (
    <footer className="user-form-footer">
      <span>
        <b>*</b> Required fields
      </span>
      <div>
        <Link className="user-form-cancel" to="/users">
          Cancel
        </Link>
        <button
          className="user-form-submit"
          type="submit"
          disabled={loading || saving || Boolean(loadError)}
        >
          {loading ? (
            <>
              <span className="user-form-spinner" />
              Loading…
            </>
          ) : saving ? (
            <>
              <span className="user-form-spinner" />
              {editing ? "Updating…" : "Creating…"}
            </>
          ) : (
            <>
              <Icon icon={editing ? "heroicons:check" : "heroicons:plus"} />
              {editing ? "Save changes" : "Create user"}
            </>
          )}
        </button>
      </div>
    </footer>
  );
}
