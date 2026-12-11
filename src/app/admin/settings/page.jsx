import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";
import { SettingsFormView } from "@/components/admin/settings/settings-form-view";

export const metadata = {
  title: "تنظیمات فروشگاه | پنل مدیریت یدک‌جلوبندی",
};

export default function AdminSettingsPage() {
  return (
    <AdminPermissionGuard permission="settings:manage">
      <SettingsFormView />
    </AdminPermissionGuard>
  );
}
