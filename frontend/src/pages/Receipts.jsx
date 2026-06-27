import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Topbar from "../components/layout/Topbar.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import Modal from "../components/ui/Modal.jsx";
import ReceiptTemplate from "../components/receipt/ReceiptTemplate.jsx";
import { receiptApi } from "../api/receipt.api.js";

export default function Receipts() {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["receipts", search],
    queryFn: async () => (await receiptApi.list({ search })).data.data,
  });

  const detailQuery = useQuery({
    queryKey: ["receipt", selected],
    queryFn: async () => (await receiptApi.get(selected)).data.data,
    enabled: !!selected,
  });

  const columns = [
    { key: "receiptNumber", header: "Receipt #", render: (r) => r.receiptNumber },
    { key: "customer", header: "Customer", render: (r) => r.customer?.fullName },
    { key: "account", header: "Account", render: (r) => r.account?.accountNumber },
    { key: "amount", header: "Amount", render: (r) => `PKR ${Number(r.paymentAmount).toLocaleString()}` },
    { key: "date", header: "Date", render: (r) => new Date(r.printedAt).toLocaleString() },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <button type="button" className="text-blue-600" onClick={() => setSelected(r._id)}>
          View
        </button>
      ),
    },
  ];

  const downloadPdf = async () => {
    const res = await receiptApi.downloadPdf(selected);
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${detailQuery.data.receiptNumber}.pdf`;
    link.click();
  };

  return (
    <div>
      <Topbar title="Receipts" />
      <div className="p-6">
        <DataTable
          columns={columns}
          data={data?.receipts || []}
          loading={isLoading}
          pagination={data?.pagination}
          onSearch={setSearch}
          searchPlaceholder="Search receipts..."
        />
      </div>

      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Receipt Details" size="lg">
        {detailQuery.data && (
          <>
            <ReceiptTemplate receipt={detailQuery.data} />
            <div className="mt-4 flex gap-3">
              <button type="button" onClick={() => window.print()} className="rounded-lg border px-4 py-2 text-sm">
                Print
              </button>
              <button type="button" onClick={downloadPdf} className="rounded-lg bg-[#1a3a5c] px-4 py-2 text-sm text-white">
                Download PDF
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
