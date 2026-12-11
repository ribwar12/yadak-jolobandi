import { AdminShell } from "@/components/admin/layout/admin-shell";
import { AuthGuard } from "@/components/shared/auth-guard";

export const metadata = {
  title: "پنل مدیریت فروشگاه | یدک‌جلوبندی",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }) {
  return (
    <AuthGuard requiredRole="admin">
      <AdminShell>{children}</AdminShell>
    </AuthGuard>
  );
}
