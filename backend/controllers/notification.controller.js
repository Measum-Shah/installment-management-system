import Notification from "../models/Notification.js";
import { success, error } from "../utils/helpers.js";

export async function listNotifications(req, res) {
  try {
    const notifications = await Notification.find()
      .populate("accountId", "accountNumber productName")
      .sort({ createdAt: -1 })
      .limit(100);

    const unreadCount = await Notification.countDocuments({ isRead: false });

    const grouped = {
      danger: notifications.filter((n) => n.type === "overdue"),
      warning: notifications.filter((n) => n.type === "upcoming"),
      info: notifications.filter((n) => ["backup", "system"].includes(n.type)),
    };

    return success(res, { notifications, grouped, unreadCount });
  } catch (err) {
    return error(res, "Failed to fetch notifications", 500, err);
  }
}

export async function markNotificationRead(req, res) {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );
    if (!notification) return error(res, "Notification not found", 404);
    return success(res, notification, "Notification marked as read");
  } catch (err) {
    return error(res, "Failed to update notification", 500, err);
  }
}

export async function markAllNotificationsRead(req, res) {
  try {
    await Notification.updateMany({ isRead: false }, { isRead: true });
    return success(res, null, "All notifications marked as read");
  } catch (err) {
    return error(res, "Failed to update notifications", 500, err);
  }
}
