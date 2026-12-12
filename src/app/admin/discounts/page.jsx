import { DiscountsManagerView } from "@/components/admin/discounts/discounts-manager-view";
import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";

export const metadata = {
  title: "تخفیف‌ها و کد تخفیف | پنل مدیریت یدک‌جلوبندی",
};

export default function AdminDiscountsPage() {
  return (
    <AdminPermissionGuard permission="discounts:manage">
      <DiscountsManagerView />
    </AdminPermissionGuard>
  );
}
