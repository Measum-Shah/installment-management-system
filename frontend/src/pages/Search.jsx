import { useState } from "react";
import Topbar from "../components/layout/Topbar.jsx";
import Badge from "../components/ui/Badge.jsx";
import { customerApi } from "../api/customer.api.js";

export default function Search() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const res = await customerApi.globalSearch(query);
      setResult(res.data.data);
      if (!res.data.data.customer && !res.data.data.accounts?.length) {
        setError("No results found.");
      }
    } catch (err) {
      setResult(null);
      setError(err.response?.data?.message || "Search failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Topbar title="Global Search" />
      <div className="space-y-6 p-6">

        {/* Search Form */}
        <form onSubmit={handleSearch} className="rounded-xl border bg-white p-5 shadow-sm">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, CNIC, phone, or account #"
            className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3a5c]"
          />
          <div className="mt-3 flex items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[#1a3a5c] px-4 py-2 text-sm text-white disabled:opacity-60"
            >
              {loading ? "Searching..." : "Search"}
            </button>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
        </form>

        {/* Customer Profile */}
        {result?.customer && (
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <h3 className="mb-3 font-semibold text-[#1a3a5c]">Customer Profile</h3>
            {/* FIX: was "grid gap--2" (double dash typo) → now "grid gap-2" */}
            <div className="grid gap-2 md:grid-cols-2 text-sm">
              <p><strong>Name:</strong> {result.customer.fullName}</p>
              <p><strong>ID:</strong> {result.customer.customerId}</p>
              <p><strong>CNIC:</strong> {result.customer.cnic}</p>
              <p><strong>Phone:</strong> {result.customer.phone}</p>
              <p>
                <strong>Status:</strong>{" "}
                <Badge label={result.customer.status} variant={result.customer.status} />
              </p>
            </div>
          </div>
        )}

        {/* Accounts */}
        {result?.accounts?.length > 0 && (
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <h3 className="mb-3 font-semibold text-[#1a3a5c]">Accounts</h3>
            <div className="space-y-3">
              {result.accounts.map((acc) => (
                <div key={acc._id} className="rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-sm">
                      {acc.accountNumber} — {acc.plan?.itemName || acc.productName || "N/A"}
                    </p>
                    <Badge label={acc.status} variant={acc.status} />
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    Remaining: PKR{" "}
                    {/* FIX: guard against undefined/null before Number() to avoid NaN */}
                    {acc.remainingBalance != null
                      ? Number(acc.remainingBalance).toLocaleString()
                      : "—"}{" "}
                    | Paid: PKR{" "}
                    {acc.totalPaid != null
                      ? Number(acc.totalPaid).toLocaleString()
                      : "—"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Guarantor */}
        {result?.guarantor && (
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <h3 className="mb-3 font-semibold text-[#1a3a5c]">Guarantor</h3>
            <p className="text-sm">
              {result.guarantor.fullName} — {result.guarantor.phone}
            </p>
          </div>
        )}

        {/* Recent Payments */}
        {result?.payments?.length > 0 && (
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <h3 className="mb-3 font-semibold text-[#1a3a5c]">Recent Payments</h3>
            <div className="space-y-2">
              {result.payments.map((p) => (
                <div
                  key={p._id}
                  className="flex justify-between rounded border px-3 py-2 text-sm"
                >
                  <span>{p.paymentId}</span>
                  <span>PKR {Number(p.amount).toLocaleString()}</span>
                  <span>{new Date(p.paymentDate).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}