import { BlogManagerView } from "@/components/admin/blog/blog-manager-view";
import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";

export const metadata = {
  title: "مقالات و راهنمای فنی | پنل مدیریت یدک‌جلوبندی",
};

export default function AdminBlogPage() {
  return (
    <AdminPermissionGuard permission="blog:manage">
      <BlogManagerView />
    </AdminPermissionGuard>
  );
}
