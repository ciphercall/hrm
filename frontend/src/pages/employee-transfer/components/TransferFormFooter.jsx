import React from "react";
import Icon from "@/components/ui/Icon";

export default function TransferFormFooter({ saving, edit, blocked }) {
  return (
    <footer className="employee-form-footer">
      <div>
        <button
          type="submit"
          className="employee-button primary"
          disabled={saving || blocked}
        >
          {saving ? "Saving…" : edit ? "Update transfer" : "Create transfer"}
          <Icon icon="heroicons:check" />
        </button>
      </div>
    </footer>
  );
}
