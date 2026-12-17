// Leave form-এর single submit action দেখায়।
function LeaveFormFooter({ saving, edit }) {
  return (
    <footer className="employee-form-footer">
      <div>
        <button className="employee-button primary" type="submit">
          {saving ? "Saving…" : edit ? "Update leave" : "Create leave"}
        </button>
      </div>
    </footer>
  );
}

/** Resolves the route id and remounts form state when the selected leave changes. */

export default LeaveFormFooter;
