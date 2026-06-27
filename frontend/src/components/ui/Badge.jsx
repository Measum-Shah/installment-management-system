const variants = {
  active: "bg-green-100 text-green-800",
  completed: "bg-blue-100 text-blue-800",
  defaulter: "bg-red-100 text-red-800",
  defaulted: "bg-red-100 text-red-800",
  cancelled: "bg-gray-100 text-gray-800",
  success: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
  LOGIN: "bg-indigo-100 text-indigo-800",
  LOGOUT: "bg-gray-100 text-gray-800",
  CREATE: "bg-green-100 text-green-800",
  UPDATE: "bg-amber-100 text-amber-800",
  DELETE: "bg-red-100 text-red-800",
  PAYMENT: "bg-blue-100 text-blue-800",
  BACKUP: "bg-purple-100 text-purple-800",
  RESTORE: "bg-orange-100 text-orange-800",
};

export default function Badge({ label, variant = "active" }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
        variants[variant] || "bg-slate-100 text-slate-800"
      }`}
    >
      {label || variant}
    </span>
  );
}
