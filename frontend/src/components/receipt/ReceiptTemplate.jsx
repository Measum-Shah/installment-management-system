import { useState } from "react";
import { receiptApi } from "../../api/receipt.api.js";

export default function ReceiptTemplate({ receipt }) {
  const [downloading, setDownloading] = useState(false);

  if (!receipt) return null;

  const customer = receipt.customer || {};
  const account = receipt.account || {};
  const payment = receipt.payment || {};

  const handlePrint = () => window.print();

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await receiptApi.downloadPdf(receipt._id);
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${receipt.receiptNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Download failed", err);
      alert("Failed to download receipt PDF.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div>
      <style>{`
        @media print {
          @page { size: 80mm auto; margin: 0; }
          body * { visibility: hidden; }
          #receipt-print-area, #receipt-print-area * { visibility: visible; }
          #receipt-print-area {
            position: absolute; left: 0; top: 0;
            width: 72mm; padding: 4px 6px; margin: 0;
            font-size: 11px;
          }
          #receipt-actions { display: none !important; }
        }
      `}</style>

      <div id="receipt-print-area" className="mx-auto max-w-md rounded-lg border bg-white p-6 text-sm text-slate-800">
        <div className="border-b border-slate-300 pb-4 text-center">
          <h2 className="text-xl font-bold text-[#1a3a5c]">IMS Store</h2>
          <p className="text-xs text-slate-500">Installment Payment Receipt</p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <Field label="Receipt No" value={receipt.receiptNumber} />
          <Field label="Date" value={new Date(receipt.printedAt).toLocaleString()} />
          <Field label="Customer" value={customer.fullName} />
          <Field label="Customer ID" value={customer.customerId} />
          <Field label="Account" value={account.accountNumber} />
          <Field label="Product" value={receipt.productName} />
          <Field label="Payment ID" value={payment.paymentId} />
          <Field label="Installment #" value={payment.installmentNumber} />
          <Field label="Collected By" value={receipt.employeeName} />
        </div>

        <div className="mt-4 rounded-lg bg-slate-50 p-4">
          <Field label="Payment Amount" value={`PKR ${Number(receipt.paymentAmount).toLocaleString()}`} />
          <Field label="Previous Balance" value={`PKR ${Number(receipt.previousBalance).toLocaleString()}`} />
          <Field label="Current Balance" value={`PKR ${Number(receipt.currentBalance).toLocaleString()}`} />
          <Field label="Total Paid" value={`PKR ${Number(receipt.totalPaid).toLocaleString()}`} />
          <Field label="Remaining Balance" value={`PKR ${Number(receipt.remainingBalance).toLocaleString()}`} />
        </div>

        <div className="mt-6 border-t border-dashed pt-4 text-center font-mono tracking-widest">
          |||| {receipt.receiptNumber} ||||
        </div>
      </div>

      <div id="receipt-actions" className="mx-auto mt-4 flex max-w-md justify-center gap-3">
        <button
          type="button"
          onClick={handlePrint}
          className="rounded-lg bg-[#1a3a5c] px-4 py-2 text-sm text-white hover:bg-[#153049]"
        >
          Print Receipt
        </button>
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="rounded-lg border border-[#1a3a5c] px-4 py-2 text-sm text-[#1a3a5c] hover:bg-slate-50 disabled:opacity-50"
        >
          {downloading ? "Generating..." : "Download PDF"}
        </button>
      </div>
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <p className="text-[10px] uppercase text-slate-500">{label}</p>
      <p className="font-semibold">{value || "-"}</p>
    </div>
  );
}