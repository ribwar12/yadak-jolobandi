import { Suspense } from "react";
import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";
import { QuickPricingView } from "@/components/admin/quick-pricing/quick-pricing-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = {
  title: "ویرایش سریع قیمت و انبار | پنل مدیریت یدک‌جلوبندی",
};

export default function AdminQuickPricingPage() {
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
        <QuickPricingView />
      </Suspense>
    </AdminPermissionGuard>
  );
}
