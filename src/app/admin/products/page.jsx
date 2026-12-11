import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";
import { ProductsManagerView } from "@/components/admin/products/products-manager-view";

export const metadata = {
  title: "مدیریت محصولات و پک‌ها | پنل مدیریت یدک‌جلوبندی",
};

export default function AdminProductsPage() {
  return (
    <AdminPermissionGuard permission="products:manage">
      <ProductsManagerView />
    </AdminPermissionGuard>
  );
}
