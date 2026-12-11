import { DashboardView } from "@/components/admin/dashboard/dashboard-view";
import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";

export const metadata = {
  title: "پیشخوان مدیریت | یدک‌جلوبندی",
};

export default function AdminDashboardPage() {
  return (
    <AdminPermissionGuard permission="dashboard:view">
      <DashboardView />
    </AdminPermissionGuard>
  );
}
