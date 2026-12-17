import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import ProvidentFundService from "@/services/ProvidentFundService";
import {
  fundName,
  statusOptions,
} from "@/pages/provident-fund/providentFundFields";
const update = (id, status) =>
  new ProvidentFundService().updateStatus(id, status);
export default function UpdateProvidentFundStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="ProvidentFund status update"
      options={statusOptions}
      onUpdate={update}
      recordLabel={fundName}
    />
  );
}
