import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Topbar from "../components/layout/Topbar.jsx";
import Badge from "../components/ui/Badge.jsx";
import Modal from "../components/ui/Modal.jsx";
import { planApi } from "../api/plan.api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../utils/formError.js";

const emptyForm = {
  itemName: "",
  category: "Mobile Phone",
  cashPrice: "",
  installmentPrice: "",
  downPayment: "",
  durationMonths: "",
  frequency: "monthly",
  notes: "",
};

const categories = ["Mobile Phone", "Electronics", "Motorcycle", "Furniture", "Appliances", "Other"];

export default function Plans() {
  const { isAdmin } = useAuth();
  const qc = useQueryClient();
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editPlan, setEditPlan] = useState(null);

  const monthlyAmount = useMemo(() => {
    const ip = Number(form.installmentPrice || 0);
    const dp = Number(form.downPayment || 0);
    const dur = Number(form.durationMonths || 0);
    return dur > 0 ? Math.round((ip - dp) / dur) : 0;
  }, [form.installmentPrice, form.downPayment, form.durationMonths]);

  const { data: plans = [], isLoading } = useQuery({
    queryKey: ["plans"],
    queryFn: async () => (await planApi.list()).data.data,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => planApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["plans"] }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => planApi.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["plans"] }),
  });

  const toggleMutation = useMutation({
    mutationFn: (id) => planApi.toggle(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["plans"] }),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");
    try {
      await createMutation.mutateAsync({
        ...form,
        cashPrice: Number(form.cashPrice),
        installmentPrice: Number(form.installmentPrice),
        downPayment: Number(form.downPayment || 0),
        durationMonths: Number(form.durationMonths),
      });
      setForm(emptyForm);
      setFormSuccess("Plan created successfully.");
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to create plan"));
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await updateMutation.mutateAsync({
        id: editPlan._id,
        payload: {
          ...editPlan,
          cashPrice: Number(editPlan.cashPrice),
          installmentPrice: Number(editPlan.installmentPrice),
          downPayment: Number(editPlan.downPayment || 0),
          durationMonths: Number(editPlan.durationMonths),
        },
      });
      setEditPlan(null);
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to update plan"));
    }
  };

  return (
    <div>
      <Topbar title="Installment Plans" />
      <div className="space-y-6 p-6">
        {isAdmin && (
          <form onSubmit={handleSubmit} className="rounded-xl border bg-white p-5 shadow-sm">
            <h3 className="mb-4 font-semibold">Create Plan</h3>
            <div className="grid gap-3 md:grid-cols-3">
              <input placeholder="Item name" required value={form.itemName} onChange={(e) => setForm({ ...form, itemName: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" />
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded-lg border px-3 py-2 text-sm">
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <select value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} className="rounded-lg border px-3 py-2 text-sm">
                <option value="weekly">Weekly</option>
                <option value="biweekly">Biweekly</option>
                <option value="monthly">Monthly</option>
                <option value="custom">Custom</option>
              </select>
              <input type="number" min="0" placeholder="Cash price" required value={form.cashPrice} onChange={(e) => setForm({ ...form, cashPrice: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" />
              <input type="number" min="0" placeholder="Installment price" required value={form.installmentPrice} onChange={(e) => setForm({ ...form, installmentPrice: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" />
              <input type="number" min="0" placeholder="Down payment" value={form.downPayment} onChange={(e) => setForm({ ...form, downPayment: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" />
              <input type="number" min="1" placeholder="Duration (months)" required value={form.durationMonths} onChange={(e) => setForm({ ...form, durationMonths: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" />
              <div className="flex items-center rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-800">
                Monthly Amount: PKR {monthlyAmount.toLocaleString()}
              </div>
              <input placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="rounded-lg border px-3 py-2 text-sm md:col-span-3" />
            </div>
            {formError && <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</div>}
            {formSuccess && <div className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{formSuccess}</div>}
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="mt-4 rounded-lg bg-[#1a3a5c] px-4 py-2 text-sm text-white hover:bg-[#153049] disabled:opacity-50"
            >
              {createMutation.isPending ? "Creating..." : "Create Plan"}
            </button>
          </form>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {isLoading ? (
            <p className="text-sm text-slate-400">Loading plans...</p>
          ) : plans.length === 0 ? (
            <p className="text-sm text-slate-400">No plans created yet.</p>
          ) : (
            plans.map((plan) => (
              <div key={plan._id} className="rounded-xl border bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-slate-500">{plan.planId}</p>
                    <h4 className="text-lg font-semibold">{plan.itemName}</h4>
                    <p className="text-sm text-slate-600">{plan.category}</p>
                  </div>
                  <Badge label={plan.isActive ? "active" : "cancelled"} variant={plan.isActive ? "active" : "cancelled"} />
                </div>
                <div className="mt-4 space-y-1 text-sm">
                  <p>Cash: PKR {Number(plan.cashPrice).toLocaleString()}</p>
                  <p>Installment: PKR {Number(plan.installmentPrice).toLocaleString()}</p>
                  <p>Down Payment: PKR {Number(plan.downPayment || 0).toLocaleString()}</p>
                  <p>Monthly: PKR {Number(plan.monthlyAmount).toLocaleString()}</p>
                  <p>Duration: {plan.durationMonths} months ({plan.frequency})</p>
                </div>
                {isAdmin && (
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditPlan(plan)}
                      className="rounded-lg border px-3 py-1.5 text-sm hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleMutation.mutate(plan._id)}
                      className="rounded-lg border px-3 py-1.5 text-sm hover:bg-slate-50"
                    >
                      {plan.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <Modal isOpen={!!editPlan} onClose={() => setEditPlan(null)} title="Edit Plan">
        {editPlan && (
          <form onSubmit={handleUpdate} className="grid gap-3">
            <input value={editPlan.itemName} onChange={(e) => setEditPlan({ ...editPlan, itemName: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" placeholder="Item name" />
            <select value={editPlan.category} onChange={(e) => setEditPlan({ ...editPlan, category: e.target.value })} className="rounded-lg border px-3 py-2 text-sm">
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <input type="number" value={editPlan.cashPrice} onChange={(e) => setEditPlan({ ...editPlan, cashPrice: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" placeholder="Cash price" />
            <input type="number" value={editPlan.installmentPrice} onChange={(e) => setEditPlan({ ...editPlan, installmentPrice: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" placeholder="Installment price" />
            <input type="number" value={editPlan.downPayment || 0} onChange={(e) => setEditPlan({ ...editPlan, downPayment: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" placeholder="Down payment" />
            <input type="number" value={editPlan.durationMonths} onChange={(e) => setEditPlan({ ...editPlan, durationMonths: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" placeholder="Duration (months)" />
            <button type="submit" disabled={updateMutation.isPending} className="rounded-lg bg-[#1a3a5c] px-4 py-2 text-sm text-white hover:bg-[#153049] disabled:opacity-50">
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}