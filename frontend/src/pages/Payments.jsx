import { useMemo, useState } from "react";
import Topbar from "../components/layout/Topbar.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import Badge from "../components/ui/Badge.jsx";
import ReceiptTemplate from "../components/receipt/ReceiptTemplate.jsx";
import { accountApi } from "../api/account.api.js";
import { useCreatePayment } from "../hooks/usePayments.js";
import { useAccountPayments } from "../hooks/useAccounts.js";

export default function Payments() {
  const [query, setQuery] = useState("");
  const [account, setAccount] = useState(null);
  const [form, setForm] = useState({ amount: "", paymentDate: "", notes: "" });
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState("");
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const createPayment = useCreatePayment();
  const { data: payments = [], refetch } = useAccountPayments(account?._id);

  const isOverdue = useMemo(() => {
    if (!account?.nextDueDate) return false;
    return new Date(form.paymentDate || Date.now()) > new Date(account.nextDueDate);
  }, [account, form.paymentDate]);

  const searchAccount = async () => {
    if (!query.trim()) return;
    setError("");
    setSearching(true);
    try {
      const res = await accountApi.searchForPayment(query);
      const acc = res.data.data;
      setAccount(acc);
      setForm({
        amount: acc.installmentAmount,
        paymentDate: new Date().toISOString().slice(0, 10),
        notes: "",
      });
      setReceipt(null);
    } catch (err) {
      setAccount(null);
      setError(err.response?.data?.message || "Account not found");
    } finally {
      setSearching(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await createPayment.mutateAsync({
        accountId: account._id,
        amount: Number(form.amount),
        paymentDate: form.paymentDate,
        notes: form.notes,
      });
      setReceipt(res.data.data.receipt);
      refetch();
      const updated = await accountApi.get(account._id);
      setAccount(updated.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to record payment");
    } finally {
      setSubmitting(false);
    }
  };

  const paymentColumns = [
    { key: "paymentId", header: "Payment ID", render: (r) => r.paymentId },
    { key: "date", header: "Date", render: (r) => new Date(r.paymentDate).toLocaleDateString() },
    { key: "amount", header: "Amount", render: (r) => `PKR ${Number(r.amount).toLocaleString()}` },
    {
      key: "lateFee",
      header: "Late Fee",
      render: (r) => (r.lateFeeApplied > 0 ? <span className="font-medium text-red-600">+PKR {Number(r.lateFeeApplied).toLocaleString()}</span> : "-"),
    },
    { key: "installment", header: "Installment #", render: (r) => r.installmentNumber },
    { key: "balance", header: "Balance After", render: (r) => `PKR ${Number(r.balanceAfter).toLocaleString()}` },
  ];

  return (
    <div>
      <Topbar title="Payments" />
      <div className="space-y-6 p-6">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <h3 className="mb-3 font-semibold">Find Account</h3>
          <div className="flex gap-3">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && searchAccount()}
              placeholder="Search by customer name, CNIC, or account #"
              className="flex-1 rounded-lg border px-3 py-2 focus:border-[#1a3a5c] focus:outline-none"
            />
            <button
              type="button"
              onClick={searchAccount}
              disabled={searching}
              className="rounded-lg bg-[#1a3a5c] px-4 py-2 text-white hover:bg-[#153049] disabled:opacity-50"
            >
              {searching ? "Searching..." : "Find Account"}
            </button>
          </div>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>

        {account && (
          <>
            <div className="rounded-xl border bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold">{account.customer?.fullName}</h3>
                  <p className="text-sm text-slate-600">{account.accountNumber} — {account.productName}</p>
                </div>
                <Badge label={account.status} variant={account.status} />
              </div>
              <div className="mt-4 grid gap-3 text-sm md:grid-cols-4">
                <p>Total: <span className="font-medium">PKR {Number(account.totalAmount).toLocaleString()}</span></p>
                <p>Paid: <span className="font-medium">PKR {Number(account.totalPaid).toLocaleString()}</span></p>
                <p>Remaining: <span className="font-medium">PKR {Number(account.remainingBalance).toLocaleString()}</span></p>
                <p>
                  Next Due:{" "}
                  <span className="font-medium">
                    {account.nextDueDate ? new Date(account.nextDueDate).toLocaleDateString() : "-"}
                  </span>
                </p>
              </div>
              {isOverdue && account.status === "active" && (
                <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                  <span>⚠</span>
                  <span>
                    This payment date is past the due date. A late fee may be automatically applied to the balance.
                  </span>
                </div>
              )}
            </div>

            {account.status === "active" ? (
              <form onSubmit={handleSubmit} className="rounded-xl border bg-white p-5 shadow-sm">
                <h3 className="mb-4 font-semibold">Record Payment</h3>
                <div className="grid gap-3 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Amount</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: e.target.value })}
                      className="w-full rounded-lg border px-3 py-2 focus:border-[#1a3a5c] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Payment Date</label>
                    <input
                      type="date"
                      required
                      value={form.paymentDate}
                      onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
                      className="w-full rounded-lg border px-3 py-2 focus:border-[#1a3a5c] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Notes</label>
                    <input
                      placeholder="Optional"
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      className="w-full rounded-lg border px-3 py-2 focus:border-[#1a3a5c] focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-4 rounded-lg bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {submitting ? "Recording..." : "Submit Payment"}
                </button>
              </form>
            ) : (
              <div className="rounded-xl border bg-slate-50 p-5 text-sm text-slate-600">
                This account is <strong>{account.status}</strong> and cannot accept further payments.
              </div>
            )}

            {receipt && (
              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-semibold text-green-700">Payment Successful</h3>
                  {receipt.lateFeeApplied > 0 && (
                    <Badge label={`Late fee +PKR ${Number(receipt.lateFeeApplied).toLocaleString()}`} variant="defaulter" />
                  )}
                </div>
                <ReceiptTemplate receipt={receipt} />
              </div>
            )}

            <DataTable columns={paymentColumns} data={payments} emptyMessage="No payments yet" />
          </>
        )}
      </div>
    </div>
  );
}