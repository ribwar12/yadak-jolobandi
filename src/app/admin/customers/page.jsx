import { CustomersView } from "@/components/admin/customers/customers-view";
import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";

export const metadata = {
  title: "مدیریت مشتریان | پنل مدیریت یدک‌جلوبندی",
};

export default function AdminCustomersPage() {
  return (
    <AdminPermissionGuard permission="customers:view">
      <CustomersView />
    </AdminPermissionGuard>
  );
}
