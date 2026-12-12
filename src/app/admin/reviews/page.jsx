import { AdminPermissionGuard } from "@/components/admin/layout/permission-guard";
import { ReviewsManagerView } from "@/components/admin/reviews/reviews-manager-view";

export const metadata = {
  title: "مدیریت نظرات مشتریان | پنل مدیریت یدک‌جلوبندی",
};

export default function AdminReviewsPage() {
  return (
    <AdminPermissionGuard permission="reviews:manage">
      <ReviewsManagerView />
    </AdminPermissionGuard>
  );
}
