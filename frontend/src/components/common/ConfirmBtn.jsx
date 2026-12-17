import React from "react";

export default function ConfirmBtn({
  onConfirm,
  children = "Delete",
  className = "",
}) {
  const click = () => {
    if (confirm("Are you sure?")) onConfirm?.();
  };
  return (
    <button onClick={click} className={className}>
      {children}
    </button>
  );
}
