import React from "react";
import { Icon } from "@iconify/react";
import { eventSuffix } from "@/pcns/normalize";

// Event (without the instance app prefix) -> iconify icon + colour tone.
const TYPES = {
  "leave.submitted": ["heroicons-outline:clipboard-list", "blue"],
  "leave.approved": ["heroicons-outline:check-circle", "green"],
  "leave.rejected": ["heroicons-outline:x-circle", "rose"],
  "employee.document_expiring": ["heroicons-outline:identification", "gold"],
  "payroll.approved": ["heroicons-outline:cash", "green"],
  "probation.ending": ["heroicons-outline:clock", "gold"],
};

export default function NotificationIcon({ item }) {
  const key = eventSuffix(item?.event);
  const [icon, tone] = TYPES[key] ?? ["heroicons-outline:bell", "green"];
  return (
    <span className="pcns-icon" data-tone={tone} aria-hidden="true">
      <Icon icon={icon} width={20} height={20} />
    </span>
  );
}
