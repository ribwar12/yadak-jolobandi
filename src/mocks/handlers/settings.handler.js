import { getCollection, setCollection } from "../storage";
import { requireAuth } from "./auth.handler";

export const settingsHandlers = {
  getSettings() {
    return getCollection("settings") || {};
  },

  updateSettings(token, body = {}) {
    requireAuth(token, "admin");
    const current = getCollection("settings") || {};
    const updated = {
      ...current,
      ...body,
    };
    return setCollection("settings", updated);
  },
};
