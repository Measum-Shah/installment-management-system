import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Topbar from "../components/layout/Topbar.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import Modal from "../components/ui/Modal.jsx";
import { guarantorApi } from "../api/guarantor.api.js";
import { getErrorMessage } from "../utils/formError.js";

const emptyForm = {
  fullName: "",
  fatherName: "",
  cnic: "",
  phone: "",
  relationship: "",
  address: "",
};

export default function Guarantors() {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [editGuarantor, setEditGuarantor] = useState(null);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [files, setFiles] = useState({});
  const [previews, setPreviews] = useState({});
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["guarantors", search],
    queryFn: async () => (await guarantorApi.list({ search })).data.data,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => guarantorApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["guarantors"] }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => guarantorApi.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["guarantors"] }),
  });

  const columns = [
    { key: "fullName", header: "Name", render: (r) => r.fullName },
    { key: "cnic", header: "CNIC", render: (r) => r.cnic },
    { key: "phone", header: "Phone", render: (r) => r.phone },
    { key: "relationship", header: "Relationship", render: (r) => r.relationship || "-" },
    { key: "accounts", header: "Linked Accounts", render: (r) => r.accountCount || 0 },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex gap-3">
          <button type="button" className="text-blue-600 hover:underline" onClick={() => setSelected(r._id)}>
            View Accounts
          </button>
          <button
            type="button"
            className="text-amber-600 hover:underline"
            onClick={() => {
              setEditGuarantor(r);
              setForm({
                fullName: r.fullName || "",
                fatherName: r.fatherName || "",
                cnic: r.cnic || "",
                phone: r.phone || "",
                relationship: r.relationship || "",
                address: r.address || "",
              });
              setFiles({});
              setPreviews({
                cnicFront: r.cnicFrontUrl || null,
                cnicBack: r.cnicBackUrl || null,
              });
            }}
          >
            Edit
          </button>
        </div>
      ),
    },
  ];

  const detailQuery = useQuery({
    queryKey: ["guarantor", selected],
    queryFn: async () => (await guarantorApi.get(selected)).data.data,
    enabled: !!selected,
  });

  const handleFile = (key, file) => {
    if (!file) return;
    setFiles((prev) => ({ ...prev, [key]: file }));
    setPreviews((prev) => ({ ...prev, [key]: URL.createObjectURL(file) }));
  };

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

  const resetForm = () => {
    setForm(emptyForm);
    setFiles({});
    setPreviews({});
    setEditGuarantor(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");
    try {
      const fd = buildFormData();
      if (editGuarantor) {
        await updateMutation.mutateAsync({ id: editGuarantor._id, payload: fd });
        setFormSuccess("Guarantor updated successfully.");
      } else {
        await createMutation.mutateAsync(fd);
        setFormSuccess("Guarantor created successfully.");
      }
      resetForm();
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to save guarantor"));
    }
  };

  return (
    <div>
      <Topbar title="Guarantors" />
      <div className="grid gap-6 p-6 lg:grid-cols-2">
        <form onSubmit={handleSubmit} className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold">{editGuarantor ? "Edit Guarantor" : "Add Guarantor"}</h3>
            {editGuarantor && (
              <button type="button" onClick={resetForm} className="text-xs text-slate-500 hover:underline">
                Cancel edit
              </button>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {Object.keys(emptyForm).map((key) => (
              <div key={key} className={key === "address" ? "md:col-span-2" : ""}>
                <label className="mb-1 block text-xs font-medium capitalize text-slate-600">
                  {key.replace(/([A-Z])/g, " $1")}
                </label>
                <input
                  required={["fullName", "cnic", "phone"].includes(key)}
                  placeholder={key === "cnic" ? "12345-1234567-1" : undefined}
                  pattern={key === "cnic" ? "\\d{5}-\\d{7}-\\d{1}" : undefined}
                  title={key === "cnic" ? "CNIC format: 12345-1234567-1" : undefined}
                  value={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  className="w-full rounded-lg border px-3 py-2 text-sm focus:border-[#1a3a5c] focus:outline-none"
                />
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {["cnicFront", "cnicBack"].map((key) => (
              <div key={key}>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  {key === "cnicFront" ? "CNIC Front" : "CNIC Back"}
                </label>
                <input type="file" accept="image/*" onChange={(e) => handleFile(key, e.target.files[0])} className="text-sm" />
                {previews[key] && (
                  <img src={previews[key]} alt={key} className="mt-2 h-20 rounded border object-cover" />
                )}
              </div>
            ))}
          </div>

          {formError && <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</div>}
          {formSuccess && <div className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{formSuccess}</div>}

          <button
            type="submit"
            disabled={createMutation.isPending || updateMutation.isPending}
            className="mt-4 rounded-lg bg-[#1a3a5c] px-4 py-2 text-sm text-white hover:bg-[#153049] disabled:opacity-50"
          >
            {editGuarantor ? "Update Guarantor" : "Save Guarantor"}
          </button>
        </form>

        <DataTable
          columns={columns}
          data={data || []}
          loading={isLoading}
          onSearch={setSearch}
          searchPlaceholder="Search guarantors..."
        />
      </div>

      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Linked Customer Accounts" size="lg">
        {detailQuery.data?.accounts?.length ? (
          <div className="space-y-3">
            {detailQuery.data.accounts.map((acc) => (
              <div key={acc._id} className="rounded-lg border p-3">
                <p className="font-medium">{acc.accountNumber}</p>
                <p className="text-sm text-slate-600">
                  {acc.customer?.fullName} — {acc.productName}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No linked accounts found.</p>
        )}
      </Modal>
    </div>
  );
}