import React from "react";

const ROLE_META = {
  customer: {
    label: "Customer",
    classes: "bg-stone-100 text-stone-700 border-stone-200",
  },
  restaurant: {
    label: "Restaurant Partner",
    classes: "bg-brand-50 text-brand-700 border-brand-200",
  },
  admin: {
    label: "Admin",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
  },
  "super-admin": {
    label: "Super Admin",
    classes: "bg-stone-900 text-white border-stone-900",
  },
};

const RoleBadge = ({ role = "customer" }) => {
  const meta = ROLE_META[role] || ROLE_META.customer;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.classes}`}
    >
      {meta.label}
    </span>
  );
};

export default RoleBadge;
