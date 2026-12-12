import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";
import { ReportsView } from "@/components/admin/reports/reports-view";

export const metadata = {
  title: "گزارش فروش و مالی | پنل مدیریت یدک‌جلوبندی",
};

export default function AdminReportsPage() {
  return (
    <AdminPermissionGuard permission="reports:view">
      <ReportsView />
    </AdminPermissionGuard>
  );
}
