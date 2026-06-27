import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Topbar from "../components/layout/Topbar.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import Badge from "../components/ui/Badge.jsx";
import Modal from "../components/ui/Modal.jsx";
import ConfirmDialog from "../components/ui/ConfirmDialog.jsx";
import { employeeApi } from "../api/employee.api.js";
import { getErrorMessage } from "../utils/formError.js";

const emptyForm = { name: "", phone: "", email: "", username: "", password: "" };
const fieldLabels = { name: "Full Name", phone: "Phone", email: "Email", username: "Username", password: "Password" };

export default function Employees() {
  const qc = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [editEmployee, setEditEmployee] = useState(null);
  const [resetId, setResetId] = useState(null);
  const [disableTarget, setDisableTarget] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  const { data = [], isLoading } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => (await employeeApi.list()).data.data,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => employeeApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => employeeApi.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });

  const disableMutation = useMutation({
    mutationFn: (id) => employeeApi.disable(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      setDisableTarget(null);
    },
  });

  const resetMutation = useMutation({
    mutationFn: ({ id, password }) => employeeApi.resetPassword(id, { password }),
    onSuccess: () => {
      setResetId(null);
      setNewPassword("");
    },
  });

  const columns = [
    { key: "name", header: "Name", render: (r) => r.name },
    { key: "role", header: "Role", render: (r) => <span className="capitalize">{r.role}</span> },
    { key: "username", header: "Username", render: (r) => r.username },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge label={r.isActive ? "active" : "cancelled"} variant={r.isActive ? "active" : "cancelled"} />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex gap-3">
          <button type="button" className="text-blue-600 hover:underline" onClick={() => setEditEmployee(r)}>
            Edit
          </button>
          <button type="button" className="text-amber-600 hover:underline" onClick={() => setResetId(r._id)}>
            Reset Password
          </button>
          <button type="button" className="text-red-600 hover:underline" onClick={() => setDisableTarget(r)}>
            {r.isActive ? "Disable" : "Enable"}
          </button>
        </div>
      ),
    },
  ];

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");
    try {
      await createMutation.mutateAsync(form);
      setForm(emptyForm);
      setFormSuccess("Employee created successfully.");
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to create employee"));
    }
  };

  return (
    <div>
      <Topbar title="Employees" />
      <div className="grid gap-6 p-6 lg:grid-cols-2">
        <form onSubmit={handleCreate} className="rounded-xl border bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold">Add Employee</h3>
          {Object.keys(form).map((key) => (
            <div key={key} className="mb-3">
              <label className="mb-1 block text-xs font-medium text-slate-600">{fieldLabels[key]}</label>
              <input
                type={key === "password" ? "password" : "text"}
                required={["name", "username", "password"].includes(key)}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="w-full rounded-lg border px-3 py-2 text-sm focus:border-[#1a3a5c] focus:outline-none"
              />
            </div>
          ))}
          {formError && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</div>}
          {formSuccess && <div className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{formSuccess}</div>}
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="mt-2 rounded-lg bg-[#1a3a5c] px-4 py-2 text-sm text-white hover:bg-[#153049] disabled:opacity-50"
          >
            {createMutation.isPending ? "Creating..." : "Create Employee"}
          </button>
        </form>

        <DataTable columns={columns} data={data} loading={isLoading} emptyMessage="No employees yet" />
      </div>

      <Modal isOpen={!!editEmployee} onClose={() => setEditEmployee(null)} title="Edit Employee">
        {editEmployee && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await updateMutation.mutateAsync({
                id: editEmployee._id,
                payload: {
                  name: editEmployee.name,
                  phone: editEmployee.phone,
                  email: editEmployee.email,
                },
              });
              setEditEmployee(null);
            }}
            className="space-y-3"
          >
            {["name", "phone", "email"].map((key) => (
              <div key={key}>
                <label className="mb-1 block text-xs font-medium text-slate-600">{fieldLabels[key]}</label>
                <input
                  value={editEmployee[key] || ""}
                  onChange={(e) => setEditEmployee({ ...editEmployee, [key]: e.target.value })}
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
            ))}
            <button type="submit" className="rounded-lg bg-[#1a3a5c] px-4 py-2 text-sm text-white hover:bg-[#153049]">
              Save
            </button>
          </form>
        )}
      </Modal>

      <Modal isOpen={!!resetId} onClose={() => setResetId(null)} title="Reset Password">
        <input
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="New password"
          className="w-full rounded-lg border px-3 py-2 text-sm"
        />
        <button
          type="button"
          disabled={!newPassword || resetMutation.isPending}
          onClick={() => resetMutation.mutate({ id: resetId, password: newPassword })}
          className="mt-4 rounded-lg bg-[#1a3a5c] px-4 py-2 text-sm text-white hover:bg-[#153049] disabled:opacity-50"
        >
          {resetMutation.isPending ? "Resetting..." : "Reset Password"}
        </button>
      </Modal>

      <ConfirmDialog
        isOpen={!!disableTarget}
        onClose={() => setDisableTarget(null)}
        onConfirm={() => disableMutation.mutate(disableTarget._id)}
        title={disableTarget?.isActive ? "Disable Employee" : "Enable Employee"}
        message={
          disableTarget?.isActive
            ? `${disableTarget?.name} will no longer be able to log in.`
            : `${disableTarget?.name} will regain access to log in.`
        }
        confirmText={disableTarget?.isActive ? "Disable" : "Enable"}
        loading={disableMutation.isPending}
      />
    </div>
  );
}