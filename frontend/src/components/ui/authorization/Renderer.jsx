import React, { useMemo } from "react";
import AuthorizationService from "@/services/AuthorizationService";
import { useSelector } from "react-redux";
import StatusReadOnly from "../StatusReadOnly";

const Renderer = ({ permissions = [], status = null, children }) => {
  const { user } = useSelector((state) => state.auth);

  const authorization = useMemo(
    () => new AuthorizationService(user || null),
    [user]
  );

  if (authorization.canRender(permissions, user?.permissions || [])) {
    return <>{children}</>;
  } else {
    if (status) {
      return <StatusReadOnly status={status} />;
    } else {
      return null;
    }
  }
};

export default Renderer;
