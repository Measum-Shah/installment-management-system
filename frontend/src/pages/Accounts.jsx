import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Topbar from "../components/layout/Topbar.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import Badge from "../components/ui/Badge.jsx";
import { useAccounts, useCreateAccount } from "../hooks/useAccounts.js";
import { customerApi } from "../api/customer.api.js";
import { planApi } from "../api/plan.api.js";
import { guarantorApi } from "../api/guarantor.api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../utils/formError.js";

const emptyWizard = {
  customer: "",
  guarantor: "",
  plan: "",
  serialNumber: "",
  saleDate: new Date().toISOString().slice(0, 10),
  productName: "",
  downPayment: "",
};

export default function Accounts() {
  const { isAdmin } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [step, setStep] = useState(1);
  const [wizard, setWizard] = useState(emptyWizard);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  const { data, isLoading } = useAccounts({ page, limit: 10, search });
  const createMutation = useCreateAccount();

  const { data: customers = [] } = useQuery({
    queryKey: ["customers-select"],
    queryFn: async () => (await customerApi.list({ limit: 100 })).data.data.customers,
  });

  const { data: plans = [] } = useQuery({
    queryKey: ["plans-select"],
    queryFn: async () => (await planApi.list()).data.data,
  });

  const { data: guarantors = [] } = useQuery({
    queryKey: ["guarantors-select"],
    queryFn: async () => (await guarantorApi.list()).data.data,
  });

  const selectedPlan = plans.find((p) => p._id === wizard.plan);
  const selectedCustomer = customers.find((c) => c._id === wizard.customer);

  const effectiveDownPayment = wizard.downPayment !== "" ? Number(wizard.downPayment) : Number(selectedPlan?.downPayment || 0);
  const effectiveTotal = Number(selectedPlan?.installmentPrice || 0);
  const effectiveRemaining = Math.max(0, effectiveTotal - effectiveDownPayment);

  const columns = useMemo(
    () => [
      { key: "accountNumber", header: "Account #", render: (r) => r.accountNumber },
      { key: "customer", header: "Customer", render: (r) => r.customer?.fullName },
      { key: "product", header: "Product", render: (r) => r.productName },
      { key: "total", header: "Total", render: (r) => `PKR ${Number(r.totalAmount).toLocaleString()}` },
      { key: "paid", header: "Paid", render: (r) => `PKR ${Number(r.totalPaid).toLocaleString()}` },
      { key: "remaining", header: "Remaining", render: (r) => `PKR ${Number(r.remainingBalance).toLocaleString()}` },
      { key: "nextDue", header: "Next Due", render: (r) => r.nextDueDate ? new Date(r.nextDueDate).toLocaleDateString() : "-" },
      { key: "status", header: "Status", render: (r) => <Badge label={r.status} variant={r.status} /> },
    ],
    []
  );

  const resetWizard = () => {
    setStep(1);
    setWizard(emptyWizard);
  };

  const handleCreate = async () => {
    setFormError("");
    setFormSuccess("");
    try {
      await createMutation.mutateAsync({
        customer: wizard.customer,
        guarantor: wizard.guarantor || undefined,
        plan: wizard.plan,
        serialNumber: wizard.serialNumber,
        saleDate: wizard.saleDate,
        productName: wizard.productName || selectedPlan?.itemName,
        downPayment: effectiveDownPayment,
      });
      resetWizard();
      setFormSuccess("Account created successfully.");
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to create account"));
    }
  };

  return (
    <div>
      <Topbar title="Accounts" />
      <div className="space-y-6 p-6">
        {isAdmin && (
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold">Create Account Wizard</h3>
              {step > 1 && (
                <button type="button" onClick={resetWizard} className="text-xs text-slate-500 hover:underline">
                  Reset
                </button>
              )}
            </div>
            <div className="mb-4 flex gap-2">
              {[1, 2, 3].map((s) => (
                <div key={s} className={`rounded-full px-3 py-1 text-xs ${step === s ? "bg-[#1a3a5c] text-white" : "bg-slate-100 text-slate-500"}`}>
                  Step {s}
                </div>
              ))}
            </div>

            {step === 1 && (
              <div className="space-y-3">
                <select
                  value={wizard.customer}
                  onChange={(e) => setWizard({ ...wizard, customer: e.target.value })}
                  className="w-full rounded-lg border px-3 py-2"
                >
                  <option value="">Select Customer</option>
                  {customers.map((c) => (
                    <option key={c._id} value={c._id}>{c.fullName} ({c.customerId})</option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!wizard.customer}
                  onClick={() => setStep(2)}
                  className="rounded-lg bg-[#1a3a5c] px-4 py-2 text-sm text-white disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-3 md:grid-cols-2">
                <select
                  value={wizard.plan}
                  onChange={(e) => setWizard({ ...wizard, plan: e.target.value })}
                  className="rounded-lg border px-3 py-2"
                >
                  <option value="">Select Plan</option>
                  {plans.filter((p) => p.isActive).map((p) => (
                    <option key={p._id} value={p._id}>{p.itemName} ({p.planId})</option>
                  ))}
                </select>
                <select
                  value={wizard.guarantor}
                  onChange={(e) => setWizard({ ...wizard, guarantor: e.target.value })}
                  className="rounded-lg border px-3 py-2"
                >
                  <option value="">Select Guarantor (optional)</option>
                  {guarantors.map((g) => (
                    <option key={g._id} value={g._id}>{g.fullName}</option>
                  ))}
                </select>
                <input
                  placeholder="Serial number"
                  value={wizard.serialNumber}
                  onChange={(e) => setWizard({ ...wizard, serialNumber: e.target.value })}
                  className="rounded-lg border px-3 py-2"
                />
                <input
                  type="date"
                  value={wizard.saleDate}
                  onChange={(e) => setWizard({ ...wizard, saleDate: e.target.value })}
                  className="rounded-lg border px-3 py-2"
                />
                <div>
                  <input
                    type="number"
                    min="0"
                    placeholder={`Down payment (default PKR ${Number(selectedPlan?.downPayment || 0).toLocaleString()})`}
                    value={wizard.downPayment}
                    onChange={(e) => setWizard({ ...wizard, downPayment: e.target.value })}
                    className="w-full rounded-lg border px-3 py-2"
                  />
                  <p className="mt-1 text-xs text-slate-400">Leave blank to use the plan's default down payment.</p>
                </div>
                <input
                  placeholder={`Product name (default: ${selectedPlan?.itemName || ""})`}
                  value={wizard.productName}
                  onChange={(e) => setWizard({ ...wizard, productName: e.target.value })}
                  className="rounded-lg border px-3 py-2"
                />
                <div className="flex gap-2 md:col-span-2">
                  <button type="button" onClick={() => setStep(1)} className="rounded-lg border px-4 py-2 text-sm">
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={!wizard.plan}
                    onClick={() => setStep(3)}
                    className="rounded-lg bg-[#1a3a5c] px-4 py-2 text-sm text-white disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3">
                <div className="rounded-lg bg-slate-50 p-4 text-sm">
                  <p><strong>Customer:</strong> {selectedCustomer?.fullName}</p>
                  <p><strong>Plan:</strong> {selectedPlan?.itemName}</p>
                  <p><strong>Total Price:</strong> PKR {effectiveTotal.toLocaleString()}</p>
                  <p><strong>Down Payment:</strong> PKR {effectiveDownPayment.toLocaleString()}</p>
                  <p><strong>Remaining After Down Payment:</strong> PKR {effectiveRemaining.toLocaleString()}</p>
                  <p><strong>Monthly Installment:</strong> PKR {Number(selectedPlan?.monthlyAmount || 0).toLocaleString()}</p>
                </div>
                {formError && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</div>}
                {formSuccess && <div className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{formSuccess}</div>}
                <div className="flex gap-2">
                  <button type="button" onClick={() => setStep(2)} className="rounded-lg border px-4 py-2 text-sm">
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={createMutation.isPending}
                    onClick={handleCreate}
                    className="rounded-lg bg-green-600 px-4 py-2 text-sm text-white disabled:opacity-50"
                  >
                    {createMutation.isPending ? "Creating..." : "Create Account"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <DataTable
          columns={columns}
          data={data?.accounts || []}
          loading={isLoading}
          pagination={data?.pagination}
          onPageChange={setPage}
          onSearch={(v) => { setSearch(v); setPage(1); }}
          searchPlaceholder="Search accounts..."
        />
      </div>
    </div>
  );
}