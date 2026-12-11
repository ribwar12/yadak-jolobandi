import { CatalogManagerView } from "@/components/admin/catalog/catalog-manager-view";
import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";

export const metadata = {
  title: "مدیریت خودروها، دسته‌ها و برندها | پنل مدیریت یدک‌جلوبندی",
};

export default function AdminCatalogPage() {
  return (
    <AdminPermissionGuard permission="catalog:manage">
      <CatalogManagerView />
    </AdminPermissionGuard>
  );
}
