import { getCollection, setCollection } from "../storage";
import { appendAuditLog } from "./audit.helper";
import { requireAdminPermission } from "./auth.handler";

export const settingsHandlers = {
  getSettings() {
    return getCollection("settings") || {};
  },

  updateSettings(token, body = {}) {
    const admin = requireAdminPermission(token, "settings:manage");
    const current = getCollection("settings") || {};
    const updated = {
      ...current,
      ...body,
    };
    const saved = setCollection("settings", updated);
    appendAuditLog(admin, {
      action: "update",
      entity: "settings",
      entityId: "site_settings",
      summary:
        body.priceUpdateMode !== undefined && body.priceUpdateMode !== current.priceUpdateMode
          ? body.priceUpdateMode
            ? "فعال‌سازی حالت اضطراری نوسان بازار (مسدودسازی سفارش آنلاین)"
            : "غیرفعال‌سازی حالت نوسان بازار و بازگشایی فروشگاه"
          : "بروزرسانی تنظیمات فروشگاه و ارسال",
    });
    return saved;
  },
};
