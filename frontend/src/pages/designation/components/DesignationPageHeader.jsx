import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";

// Page title, summary এবং create permission button দেখায়।
/** Presents the unchanged page title and create permission. */
function DesignationPageHeader() {
  return (
    <header className="employee-page-heading">
      <div>
        <h1>DESIGNATIONS</h1>
        <p>Manage job titles, departments, leave days and facility types.</p>
      </div>
      <Renderer permissions={[permissions.designation.create]}>
        <Link className="employee-button primary" to="/designation-create">
          <Icon icon="heroicons:plus" />
          Add designation
        </Link>
      </Renderer>
    </header>
  );
}

export default DesignationPageHeader;
