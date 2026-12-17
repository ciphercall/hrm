import Button from "../Button";
import CSVClass from "./CSVClass";

const ExportCSV = ({ data = [] }) => {
  function onExport(arr) {
    const csvDriver = new CSVClass();
    csvDriver.download(arr);
  }

  return (
    <Button
      className="btn-sm btn-info text-black my-2"
      onClick={() => onExport(data)}
    >
      Export
    </Button>
  );
};

export default ExportCSV;
