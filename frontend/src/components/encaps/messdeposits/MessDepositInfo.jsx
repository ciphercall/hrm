import Loading from "@/components/Loading";
import NameValue from "@/components/ui/NameValue";

const MessDepositInfo = ({ data, loading }) => {
  if (!data) return null;

  if (loading) return <Loading />;

  function employee(emp) {
    return `${emp?.first_name} ${emp?.last_name} (${emp?.emp_id})`;
  }

  return (
    <div className="grid grid-cols-4">
      <NameValue name="Employee" value={employee(data?.employee)} />
      <NameValue name="Deposit Balance" value={data?.totalDepAmount} />
      <NameValue name="Department" value={data?.department?.name} />
      <NameValue name="Sector" value={data?.sector?.name} />
    </div>
  );
};

export default MessDepositInfo;
