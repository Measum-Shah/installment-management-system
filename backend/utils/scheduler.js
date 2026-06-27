import cron from "node-cron";
import Account from "../models/Account.js";
import Customer from "../models/Customer.js";
import Notification from "../models/Notification.js";
import Settings from "../models/Settings.js";
import { createBackup } from "./backup.js";
import { startOfDay } from "./helpers.js";

async function runOverdueDetection() {
  const today = startOfDay(new Date());
  const overdueAccounts = await Account.find({
    status: "active",
    nextDueDate: { $lt: today },
  }).populate("customer");

  let defaultedCount = 0;
  let notificationCount = 0;

  for (const account of overdueAccounts) {
    const daysOverdue = Math.floor(
      (today - startOfDay(account.nextDueDate)) / (1000 * 60 * 60 * 24)
    );

    if (daysOverdue >= 30) {
      account.status = "defaulted";
      await account.save();

      if (account.customer) {
        account.customer.status = "defaulter";
        await account.customer.save();
      }
      defaultedCount += 1;
    }

    const existing = await Notification.findOne({
      type: "overdue",
      accountId: account._id,
      createdAt: { $gte: today },
    });

    if (!existing) {
      await Notification.create({
        type: "overdue",
        title: "Overdue Account",
        message: `Account ${account.accountNumber} is ${daysOverdue} day(s) overdue`,
        accountId: account._id,
        daysOverdue,
      });
      notificationCount += 1;
    }
  }

  // eslint-disable-next-line no-console
  console.log(
    `[Scheduler] Overdue detection complete. Checked: ${overdueAccounts.length}, Defaulted: ${defaultedCount}, Notifications: ${notificationCount}`
  );
}

async function runDailyBackup() {
  try {
    const result = await createBackup();
    console.log(`[Scheduler] Daily backup created: ${result.filename}`);
  } catch (err) {
    console.error("[Scheduler] Daily backup failed:", err.message);
    await Notification.create({
      type: "backup",
      title: "Backup Failed",
      message: err.message,
      status: "failed",
    });
  }
}
export function startSchedulers() {
  cron.schedule("0 0 * * *", runOverdueDetection, { timezone: "Asia/Karachi" });
  cron.schedule("0 2 * * *", runDailyBackup, { timezone: "Asia/Karachi" });

  // eslint-disable-next-line no-console
  console.log("[Scheduler] Cron jobs started (overdue: midnight, backup: 2:00 AM)");
}

export { runOverdueDetection, runDailyBackup };
