import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Topbar from "../components/layout/Topbar.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import { notificationApi } from "../api/notification.api.js";

const groups = [
  { key: "danger", title: "Overdue Alerts", tone: "border-red-200 bg-red-50" },
  { key: "warning", title: "Upcoming Due", tone: "border-amber-200 bg-amber-50" },
  { key: "info", title: "System & Backup", tone: "border-blue-200 bg-blue-50" },
];

export default function Notifications() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => (await notificationApi.list()).data.data,
  });

  const markReadMutation = useMutation({
    mutationFn: (id) => notificationApi.markRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["notifications-count"] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["notifications-count"] });
    },
  });

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div>
      <Topbar title="Notifications" />
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">
            {data?.unreadCount || 0} unread notification{data?.unreadCount === 1 ? "" : "s"}
          </p>
          <button
            type="button"
            onClick={() => markAllReadMutation.mutate()}
            disabled={!data?.unreadCount || markAllReadMutation.isPending}
            className="rounded-lg border px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Mark all as read
          </button>
        </div>

        {groups.map((group) => (
          <div key={group.key} className={`rounded-xl border p-5 ${group.tone}`}>
            <h3 className="mb-4 font-semibold">{group.title}</h3>
            <div className="space-y-3">
              {(data?.grouped?.[group.key] || []).length === 0 ? (
                <p className="text-sm text-slate-600">No notifications</p>
              ) : (
                data.grouped[group.key].map((n) => (
                  <button
                    key={n._id}
                    type="button"
                    onClick={() => !n.isRead && markReadMutation.mutate(n._id)}
                    className={`block w-full rounded-lg border bg-white p-4 text-left transition hover:shadow-sm ${n.isRead ? "opacity-60" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-medium">{n.title}</p>
                      {!n.isRead && <span className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-blue-500" />}
                    </div>
                    <p className="text-sm text-slate-600">{n.message}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}