import { AdminsManagerView } from "@/components/admin/admins/admins-manager-view";
import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";

export const metadata = {
  title: "مدیران و سطوح دسترسی | پنل مدیریت یدک‌جلوبندی",
};

export default function AdminAdminsPage() {
  return (
    <AdminPermissionGuard permission="admins:manage">
      <AdminsManagerView />
    </AdminPermissionGuard>
  );
}
