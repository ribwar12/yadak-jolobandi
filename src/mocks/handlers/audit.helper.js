import { getCollection, setCollection } from "../storage";

export function appendAuditLog(
  actor,
  { action, entity, entityId = null, summary, details = null }
) {
  if (!actor || !summary) return;
  const logs = getCollection("auditLogs") || [];
  const entry = {
    id: `log_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    adminId: actor.id,
    adminName: actor.fullName || actor.username || actor.phone || "مدیر",
    adminRole: actor.adminRole || "super_admin",
    action,
    entity,
    entityId,
    summary,
    details,
    createdAt: new Date().toISOString(),
  };
  const nextLogs = [entry, ...logs].slice(0, 300);
  setCollection("auditLogs", nextLogs);
}
