import React from "react";
import KeyValuePair from "@/components/ui/KeyValuePair";
import Loading from "@/components/Loading";
import PermissionsList from "./PermissionsList";
import { Link, useParams } from "react-router-dom";
import Button from "@/components/ui/Button";

const RoleDetails = ({ details }) => {
  if (!details) {
    return <Loading />;
  }
  return (
    <>
      <div className="text-left">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
          <div className="col-span-1">
            <KeyValuePair name={"Name"} value={details?.roleName} />
            <KeyValuePair
              name={"Description"}
              value={details?.description || "Not implemented"}
            />
          </div>
        </div>
        <div className="">
          <PermissionsList
            permissions={details?.permissions?.map((perm) => ({
              permissionId: Number(perm?.permissionId),
              permissionName: perm?.permissionName,
            }))}
          />
        </div>
      </div>
    </>
  );
};

export default RoleDetails;
