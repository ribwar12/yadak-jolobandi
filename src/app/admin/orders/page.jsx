import { Suspense } from "react";
import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";
import { OrdersManagerView } from "@/components/admin/orders/orders-manager-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = {
  title: "مدیریت سفارش‌ها و ارسال | پنل مدیریت یدک‌جلوبندی",
};

export default function AdminOrdersPage() {
  return (
    <AdminPermissionGuard permission="orders:manage">
      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-96 w-full rounded-xl" />
          </div>
        }
      >
        <OrdersManagerView />
      </Suspense>
    </AdminPermissionGuard>
  );
}
