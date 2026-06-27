import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Topbar from "../components/layout/Topbar.jsx";
import { authApi } from "../api/auth.api.js";

export default function Settings() {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    storeName: "",
    storeAddress: "",
    storePhone: "",
    storeEmail: "",
    storeNtn: "",
    currency: "PKR",
    dateFormat: "DD/MM/YYYY",
    gracePeriodDays: 7,
    lateFeePercent: 0,
    receiptCopies: 1,
    autoBackupTime: "02:00",
  });

  const { data } = useQuery({
    queryKey: ["settings"],
    queryFn: async () => (await authApi.getSettings()).data.data,
  });

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const updateMutation = useMutation({
    mutationFn: (payload) => authApi.updateSettings(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings"] }),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    await updateMutation.mutateAsync(form);
  };

  return (
    <div>
      <Topbar title="Settings" />
      <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-6 p-6">
        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold">Store Information</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {["storeName", "storeAddress", "storePhone", "storeEmail", "storeNtn"].map((key) => (
              <div key={key}>
                <label className="mb-1 block text-xs font-medium capitalize">
                  {key.replace(/([A-Z])/g, " $1")}
                </label>
                <input
                  value={form[key] || ""}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold">System Preferences</h3>
          <div className="grid gap-3 md:grid-cols-2">
            <input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} placeholder="Currency" className="rounded-lg border px-3 py-2 text-sm" />
            <input value={form.dateFormat} onChange={(e) => setForm({ ...form, dateFormat: e.target.value })} placeholder="Date format" className="rounded-lg border px-3 py-2 text-sm" />
            <input type="number" value={form.gracePeriodDays} onChange={(e) => setForm({ ...form, gracePeriodDays: Number(e.target.value) })} placeholder="Grace period (days)" className="rounded-lg border px-3 py-2 text-sm" />
            <input type="number" value={form.lateFeePercent} onChange={(e) => setForm({ ...form, lateFeePercent: Number(e.target.value) })} placeholder="Late fee %" className="rounded-lg border px-3 py-2 text-sm" />
            <input type="number" value={form.receiptCopies} onChange={(e) => setForm({ ...form, receiptCopies: Number(e.target.value) })} placeholder="Receipt copies" className="rounded-lg border px-3 py-2 text-sm" />
            <input type="time" value={form.autoBackupTime} onChange={(e) => setForm({ ...form, autoBackupTime: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" />
          </div>
        </section>

        <button type="submit" disabled={updateMutation.isPending} className="rounded-lg bg-[#1a3a5c] px-4 py-2 text-sm text-white">
          Save Settings
        </button>
      </form>
    </div>
  );
}
