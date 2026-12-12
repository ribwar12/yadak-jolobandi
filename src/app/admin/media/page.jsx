import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";
import { MediaManagerView } from "@/components/admin/media/media-manager-view";

export const metadata = {
  title: "کتابخانه رسانه | پنل مدیریت یدک‌جلوبندی",
};

export default function AdminMediaPage() {
  return (
    <AdminPermissionGuard permission="media:manage">
      <MediaManagerView />
    </AdminPermissionGuard>
  );
}
