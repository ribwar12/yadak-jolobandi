import { getCollection, setCollection } from "../storage";
import { requireAdminPermission } from "./auth.handler";

export const settingsHandlers = {
  getSettings() {
    return getCollection("settings") || {};
  },

  updateSettings(token, body = {}) {
    requireAdminPermission(token, "settings:manage");
    const current = getCollection("settings") || {};
    const updated = {
      ...current,
      ...body,
    };
    return setCollection("settings", updated);
  },
};
