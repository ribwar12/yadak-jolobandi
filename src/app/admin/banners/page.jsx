import { BannersManagerView } from "@/components/admin/banners/banners-manager-view";
import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";

export const metadata = {
  title: "بنرها و اسلایدر صفحه اصلی | پنل مدیریت یدک‌جلوبندی",
};

export default function AdminBannersPage() {
  return (
    <AdminPermissionGuard permission="banners:manage">
      <BannersManagerView />
    </AdminPermissionGuard>
  );
}
