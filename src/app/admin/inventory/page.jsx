import { Suspense } from "react";
import { InventoryManagerView } from "@/components/admin/inventory/inventory-manager-view";
import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = {
  title: "مدیریت انبار | پنل مدیریت یدک‌جلوبندی",
};

export default function AdminInventoryPage() {
  return (
    <AdminPermissionGuard permission="pricing:manage">
      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-96 w-full rounded-xl" />
          </div>
        }
      >
        <InventoryManagerView />
      </Suspense>
    </AdminPermissionGuard>
  );
}
