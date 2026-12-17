import Card from "@/components/ui/Card";
import dayjs from "dayjs";
import React from "react";
import BazarTotalTable from "./BazarTotalTable";
import Loading from "@/components/Loading";
import { Link } from "react-router-dom";
import Button from "@/components/ui/Button";
export const KeyValuePair = ({ name, value }) => {
  return (
    <div className="grid grid-cols-2 px-4 py-2">
      <div className="font-bold">{name}</div>
      <div className="">{value}</div>
    </div>
  );
};

const BazarDetails = ({ details }) => {
  if (!details?.id) return <Loading />;
  return (
    <>
      <div className="flex justify-end">
        <Link to={`/_print/bazd/${details?.id}`}>
          <Button
            text={"Print Bazar Invoice"}
            icon={"heroicons:printer"}
            className="bg-success-600 btn-sm"
            textColor="text-black"
          />
        </Link>
      </div>

      <div className="text-left">
        <Card>
          <div className="flex justify-between flex-wrap space-y-4 px-6 pt-6 bg-slate-50 dark:bg-slate-800 pb-6 rounded-t-md">
            <div className="space-y-[2px]">
              <span className="block text-slate-900 dark:text-slate-300 font-medium leading-5 text-xl mb-4">
                Invoice:
              </span>
              {/* <h4 className='text-slate-600 font-medium dark:text-slate-300 text-xs uppercase'>
              Invoice number:
            </h4> */}
              <div className="text-slate-500 dark:text-slate-300 font-normal leading-5 text-sm">
                Bazar ID: {details?.bId}
              </div>
              <div className="text-slate-500 dark:text-slate-300 font-normal leading-5 text-sm">
                Date: {dayjs(details?.bDate).format("dddd, MMMM D, YYYY")}
              </div>
              <div className="text-slate-500 dark:text-slate-300 font-normal leading-5 text-sm">
                Sector: {details?.sector?.name}
              </div>
            </div>
          </div>

          <BazarTotalTable
            rows={
              details?.bazarDetails?.map((item) => ({
                item: item?.itemName || item?.itemId,
                qty: item?.bQty,
                price: item?.unitPrice,
                unit: item?.unit,
                total: parseFloat(item?.bQty) * parseFloat(item?.unitPrice),
              })) || []
            }
            subTotal={details?.bazarDetails?.reduce(
              (acc, curr) =>
                acc + parseFloat(curr?.bQty) * parseFloat(curr?.unitPrice),
              0
            )}
            discount={details?.discount}
            othersAmount={details?.othersAmount}
            totalAmount={details?.totalAmount}
            sumTotalAmount={details?.sumTotalAmount}
          />
        </Card>
      </div>
    </>
  );
};

export default BazarDetails;
