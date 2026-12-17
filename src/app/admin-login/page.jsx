import { Suspense } from "react";
import { AdminLoginView } from "@/components/admin/auth/admin-login-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = {
  title: "ورود به پنل مدیریت | یدک‌جلوبندی",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
          <Skeleton className="h-[420px] w-full max-w-md rounded-2xl" />
        </div>
      }
    >
      <AdminLoginView />
    </Suspense>
  );
}
