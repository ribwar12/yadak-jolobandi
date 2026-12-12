import { AuditLogsView } from "@/components/admin/audit-logs/audit-logs-view";
import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";

export const metadata = {
  title: "لاگ فعالیت مدیران | پنل مدیریت یدک‌جلوبندی",
};

export default function AdminAuditLogsPage() {
  return (
    <AdminPermissionGuard permission="audit:view">
      <AuditLogsView />
    </AdminPermissionGuard>
  );
}
