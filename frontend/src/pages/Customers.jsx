import { useEffect, useMemo, useRef, useState } from "react";
import Topbar from "../components/layout/Topbar.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import Badge from "../components/ui/Badge.jsx";
import ConfirmDialog from "../components/ui/ConfirmDialog.jsx";
import {
  useCustomers,
  useCreateCustomer,
  useUpdateCustomer,
  useDeleteCustomer,
} from "../hooks/useCustomers.js";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../utils/formError.js";

const emptyForm = {
  fullName: "",
  fatherName: "",
  cnic: "",
  dob: "",
  gender: "Male",
  phone: "",
  phone2: "",
  address: "",
  city: "",
};

// FIX: safely coerce undefined/null → "" so inputs stay controlled
function toForm(r) {
  return {
    fullName:   r.fullName   ?? "",
    fatherName: r.fatherName ?? "",
    cnic:       r.cnic       ?? "",
    dob:        r.dob        ? r.dob.slice(0, 10) : "",
    gender:     r.gender     ?? "Male",
    phone:      r.phone      ?? "",
    phone2:     r.phone2     ?? "",
    address:    r.address    ?? "",
    city:       r.city       ?? "",
  };
}

const FIELD_LABELS = {
  fullName:   "Full Name",
  fatherName: "Father Name",
  cnic:       "CNIC",
  dob:        "Date of Birth",
  gender:     "Gender",
  phone:      "Phone",
  phone2:     "Secondary Phone",
  address:    "Address",
  city:       "City",
};

const REQUIRED_FIELDS = ["fullName", "cnic", "phone"];

export default function Customers() {
  const { isAdmin } = useAuth();
  const formRef = useRef(null);

  const [search, setSearch]         = useState("");
  const [page, setPage]             = useState(1);
  const [form, setForm]             = useState(emptyForm);
  const [files, setFiles]           = useState({});
  const [previews, setPreviews]     = useState({});
  const [editCustomer, setEditCustomer] = useState(null);
  const [deleteId, setDeleteId]     = useState(null);
  const [formError, setFormError]   = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  const { data, isLoading } = useCustomers({ search, page, limit: 10 });
  const createMutation = useCreateCustomer();
  const updateMutation = useUpdateCustomer();
  const deleteMutation = useDeleteCustomer();

  // FIX: auto-clear success message after 3 seconds
  useEffect(() => {
    if (!formSuccess) return;
    const t = setTimeout(() => setFormSuccess(""), 3000);
    return () => clearTimeout(t);
  }, [formSuccess]);

  const resetForm = () => {
    setForm(emptyForm);
    setFiles({});
    setPreviews({});
    setEditCustomer(null);
    setFormError("");
    setFormSuccess("");
  };

  // FIX: scroll form into view when editing starts (mobile UX)
  const startEdit = (r) => {
    setEditCustomer(r);
    setForm(toForm(r));
    setFiles({});
    setPreviews({
      cnicFront: r.cnicFrontUrl || null,
      cnicBack:  r.cnicBackUrl  || null,
      photo:     r.photoUrl     || null,
    });
    setFormError("");
    setFormSuccess("");
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  const columns = useMemo(
    () => [
      {
        key: "customerId",
        header: "ID",
        render: (r) => (
          <span className="font-mono text-xs text-slate-500">{r.customerId}</span>
        ),
      },
      {
        key: "fullName",
        header: "Name",
        render: (r) => <span className="font-medium">{r.fullName}</span>,
      },
      { key: "cnic",  header: "CNIC",  render: (r) => r.cnic },
      { key: "phone", header: "Phone", render: (r) => r.phone },
      {
        key: "status",
        header: "Status",
        render: (r) => <Badge label={r.status} variant={r.status} />,
      },
      {
        key: "actions",
        header: "Actions",
        render: (r) => (
          <div className="flex gap-3">
            <button
              type="button"
              className="text-blue-600 hover:underline text-sm"
              onClick={() => startEdit(r)}
            >
              Edit
            </button>
            {isAdmin && (
              <button
                type="button"
                className="text-red-600 hover:underline text-sm"
                onClick={() => setDeleteId(r._id)}
              >
                Delete
              </button>
            )}
          </div>
        ),
      },
    ],
    [isAdmin] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const buildFormData = () => {
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v !== "") fd.append(k, v);
    });
    Object.entries(files).forEach(([k, v]) => {
      if (v) fd.append(k, v);
    });
    return fd;
  };

  const handleFile = (key, file) => {
    if (!file) return;
    setFiles((prev) => ({ ...prev, [key]: file }));
    // FIX: revoke previous object URL to avoid memory leak
    setPreviews((prev) => {
      if (prev[key]?.startsWith("blob:")) URL.revokeObjectURL(prev[key]);
      return { ...prev, [key]: URL.createObjectURL(file) };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");
    try {
      const fd = buildFormData();
      if (editCustomer) {
        await updateMutation.mutateAsync({ id: editCustomer._id, formData: fd });
        setFormSuccess("Customer updated successfully.");
        setEditCustomer(null); // FIX: exit edit mode after update
      } else {
        await createMutation.mutateAsync(fd);
        setFormSuccess("Customer created successfully.");
      }
      // FIX: reset form fields but keep success message visible
      setForm(emptyForm);
      setFiles({});
      setPreviews({});
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to save customer"));
    }
  };

  return (
    <div>
      <Topbar title="Customers" />
      <div className="p-6">
        {/* FIX: stack layout — form on top, table below, always full width */}
        <div className="grid gap-6 lg:grid-cols-2">

          {/* ── FORM (admin only) ── */}
          {isAdmin && (
            <div ref={formRef} className="lg:sticky lg:top-6 lg:self-start">
              <form
                onSubmit={handleSubmit}
                className="rounded-xl border bg-white p-5 shadow-sm"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-semibold text-[#1a3a5c]">
                    {editCustomer ? "Edit Customer" : "Register New Customer"}
                  </h3>
                  {editCustomer && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="text-xs text-slate-500 hover:underline"
                    >
                      ✕ Cancel edit
                    </button>
                  )}
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  {Object.keys(emptyForm).map((key) => (
                    <div
                      key={key}
                      // FIX: address spans full width
                      className={key === "address" ? "md:col-span-2" : ""}
                    >
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        {FIELD_LABELS[key]}
                        {REQUIRED_FIELDS.includes(key) && (
                          <span className="ml-0.5 text-red-500">*</span>
                        )}
                      </label>

                      {key === "gender" ? (
                        <select
                          value={form.gender}
                          onChange={(e) => setForm({ ...form, gender: e.target.value })}
                          className="w-full rounded-lg border px-3 py-2 text-sm focus:border-[#1a3a5c] focus:outline-none"
                        >
                          <option>Male</option>
                          <option>Female</option>
                          <option>Other</option>
                        </select>
                      ) : key === "address" ? (
                        <textarea
                          rows={2}
                          value={form.address}
                          onChange={(e) => setForm({ ...form, address: e.target.value })}
                          className="w-full rounded-lg border px-3 py-2 text-sm focus:border-[#1a3a5c] focus:outline-none resize-none"
                        />
                      ) : (
                        <input
                          type={key === "dob" ? "date" : "text"}
                          required={REQUIRED_FIELDS.includes(key)}
                          placeholder={key === "cnic" ? "12345-1234567-1" : undefined}
                          pattern={key === "cnic" ? "\\d{5}-\\d{7}-\\d{1}" : undefined}
                          title={key === "cnic" ? "CNIC format: 12345-1234567-1" : undefined}
                          value={form[key]}
                          onChange={(e) =>
                            setForm({ ...form, [key]: e.target.value })
                          }
                          className="w-full rounded-lg border px-3 py-2 text-sm focus:border-[#1a3a5c] focus:outline-none"
                        />
                      )}
                    </div>
                  ))}
                </div>

                {/* ── Document Uploads ── */}
                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  {[
                    { key: "cnicFront", label: "CNIC Front" },
                    { key: "cnicBack",  label: "CNIC Back" },
                    { key: "photo",     label: "Customer Photo" },
                  ].map(({ key, label }) => (
                    <div key={key}>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        {label}
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFile(key, e.target.files[0])}
                        className="w-full text-xs text-slate-500 file:mr-2 file:rounded file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-xs"
                      />
                      {previews[key] ? (
                        <img
                          src={previews[key]}
                          alt={label}
                          className="mt-2 h-20 w-full rounded border object-cover"
                        />
                      ) : (
                        <div className="mt-2 flex h-20 items-center justify-center rounded border border-dashed bg-slate-50 text-xs text-slate-400">
                          No image
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* ── Alerts ── */}
                {formError && (
                  <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                    {formError}
                  </div>
                )}
                {formSuccess && (
                  <div className="mt-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
                    ✓ {formSuccess}
                  </div>
                )}

                <div className="mt-4 flex gap-2">
                  <button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    className="rounded-lg bg-[#1a3a5c] px-5 py-2 text-sm font-medium text-white hover:bg-[#153049] disabled:opacity-50"
                  >
                    {createMutation.isPending || updateMutation.isPending
                      ? "Saving…"
                      : editCustomer
                      ? "Update Customer"
                      : "Create Customer"}
                  </button>
                  {editCustomer && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="rounded-lg border px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}

          {/* ── TABLE ── */}
          {/* FIX: when not admin, span full width */}
          <div className={!isAdmin ? "lg:col-span-2" : ""}>
            <DataTable
              columns={columns}
              data={data?.customers || []}
              loading={isLoading}
              pagination={data?.pagination}
              onPageChange={setPage}
              onSearch={(v) => {
                setSearch(v);
                setPage(1);
              }}
              searchPlaceholder="Search by name, CNIC, phone…"
            />
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={async () => {
          await deleteMutation.mutateAsync(deleteId);
          setDeleteId(null);
        }}
        title="Delete Customer"
        message="This will soft-delete the customer record. Customers with an active installment account cannot be deleted."
        loading={deleteMutation.isPending}
      />
    </div>
  );
}