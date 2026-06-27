import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Topbar from "../components/layout/Topbar.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import ConfirmDialog from "../components/ui/ConfirmDialog.jsx";
import { backupApi } from "../api/backup.api.js";

export default function Backup() {
  const qc = useQueryClient();
  const [restoreFile, setRestoreFile] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["backups"],
    queryFn: async () => {
      const res = await backupApi.list();
      return res.data.data;
    },
  });

  const manualMutation = useMutation({
    mutationFn: () => backupApi.manual(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["backups"] }),
  });

  const restoreMutation = useMutation({
    mutationFn: (filename) => backupApi.restore(filename),
    onSuccess: () => {
      setRestoreFile(null);
      qc.invalidateQueries({ queryKey: ["backups"] });
    },
  });

  const columns = [
    {
      key: "date",
      header: "Backup Name",
      render: (r) => r.date, // e.g. "2025-06-27" or "2025-06-27_2"
    },
    {
      key: "size",
      header: "Size",
      render: (r) => `${(r.size / 1024).toFixed(1)} KB`,
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
          {r.status}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <button
          type="button"
          className="text-sm text-red-600 hover:underline"
          onClick={() => setRestoreFile(r.filename)}
        >
          Restore
        </button>
      ),
    },
  ];

  return (
    <div>
      <Topbar title="Backup & Restore" />
      <div className="space-y-6 p-6">

        {/* Manual Backup Card */}
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <h3 className="font-semibold text-[#1a3a5c]">Manual Backup</h3>
          <p className="mt-1 text-sm text-slate-500">
            Creates a local backup of all data. Running it again on the same day
            saves a new file (e.g. <code>2025-06-27_2.json</code>) without
            overwriting the previous one.
          </p>
          <button
            type="button"
            onClick={() => manualMutation.mutate()}
            disabled={manualMutation.isPending}
            className="mt-4 rounded-lg bg-[#1a3a5c] px-4 py-2 text-sm text-white disabled:opacity-60"
          >
            {manualMutation.isPending ? "Creating backup…" : "Run Manual Backup"}
          </button>
          {manualMutation.isSuccess && (
            <p className="mt-2 text-sm text-green-600">
              ✓ Backup saved: <strong>{manualMutation.data?.data?.data?.filename}</strong>
            </p>
          )}
          {manualMutation.isError && (
            <p className="mt-2 text-sm text-red-600">
              Backup failed. Please try again.
            </p>
          )}
        </div>

        {/* Backups Table */}
        <DataTable
          columns={columns}
          data={data?.backups || []}
          loading={isLoading}
        />
      </div>

      <ConfirmDialog
        isOpen={!!restoreFile}
        onClose={() => setRestoreFile(null)}
        onConfirm={() => restoreMutation.mutate(restoreFile)}
        title="Restore Backup"
        message={`Are you sure you want to restore "${restoreFile}"? This will overwrite all current data.`}
        confirmText="Restore"
        loading={restoreMutation.isPending}
      />
    </div>
  );
}