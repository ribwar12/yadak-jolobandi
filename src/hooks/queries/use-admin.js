"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { hasAdminPermission, hasAnyAdminPermission } from "@/lib/admin-permissions";
import { queryKeys } from "@/lib/query-keys";
import { adminService } from "@/services/admin.service";
import { useAuthStore } from "@/store/use-auth-store";

function useAdminAuthState() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  return {
    isAdmin: isAuthenticated && user?.role === "admin",
    user,
  };
}

function invalidateCatalogAndProducts(queryClient) {
  queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.catalog.cars });
  queryClient.invalidateQueries({ queryKey: queryKeys.catalog.categories });
  queryClient.invalidateQueries({ queryKey: queryKeys.catalog.brands });
}

export function useAdminDashboard() {
  const { isAdmin, user } = useAdminAuthState();
  return useQuery({
    queryKey: queryKeys.admin.dashboard,
    queryFn: () => adminService.getDashboard(),
    enabled: isAdmin && hasAdminPermission(user, "dashboard:view"),
  });
}

export function useAdminProducts(filters = {}) {
  const { isAdmin, user } = useAdminAuthState();
  return useQuery({
    queryKey: queryKeys.admin.products(filters),
    queryFn: () => adminService.getProducts(filters),
    enabled:
      isAdmin && hasAnyAdminPermission(user, ["products:manage", "pricing:manage"]),
  });
}

export function useAdminOrders(filters = {}) {
  const { isAdmin, user } = useAdminAuthState();
  return useQuery({
    queryKey: queryKeys.admin.orders(filters),
    queryFn: () => adminService.getOrders(filters),
    enabled: isAdmin && hasAdminPermission(user, "orders:manage"),
  });
}

export function useAdminCustomers(filters = {}) {
  const { isAdmin, user } = useAdminAuthState();
  return useQuery({
    queryKey: queryKeys.admin.customers(filters),
    queryFn: () => adminService.getCustomers(filters),
    enabled: isAdmin && hasAdminPermission(user, "customers:view"),
  });
}

export function useAdminAdmins(filters = {}) {
  const { isAdmin, user } = useAdminAuthState();
  return useQuery({
    queryKey: queryKeys.admin.admins(filters),
    queryFn: () => adminService.getAdmins(filters),
    enabled: isAdmin && hasAdminPermission(user, "admins:manage"),
  });
}

export function useAdminDiscounts(filters = {}) {
  const { isAdmin, user } = useAdminAuthState();
  return useQuery({
    queryKey: queryKeys.admin.discounts(filters),
    queryFn: () => adminService.getDiscounts(filters),
    enabled: isAdmin && hasAdminPermission(user, "discounts:manage"),
  });
}

export function useAdminReviews(filters = {}) {
  const { isAdmin, user } = useAdminAuthState();
  return useQuery({
    queryKey: queryKeys.admin.reviews(filters),
    queryFn: () => adminService.getReviews(filters),
    enabled: isAdmin && hasAdminPermission(user, "reviews:manage"),
  });
}

export function useAdminBanners() {
  const { isAdmin, user } = useAdminAuthState();
  return useQuery({
    queryKey: queryKeys.admin.banners,
    queryFn: () => adminService.getBanners(),
    enabled: isAdmin && hasAdminPermission(user, "banners:manage"),
  });
}

export function useAdminPosts(filters = {}) {
  const { isAdmin, user } = useAdminAuthState();
  return useQuery({
    queryKey: queryKeys.admin.blog(filters),
    queryFn: () => adminService.getPosts(filters),
    enabled: isAdmin && hasAdminPermission(user, "blog:manage"),
  });
}

export function useAdminReports(filters = {}) {
  const { isAdmin, user } = useAdminAuthState();
  return useQuery({
    queryKey: queryKeys.admin.reports(filters),
    queryFn: () => adminService.getReports(filters),
    enabled: isAdmin && hasAdminPermission(user, "reports:view"),
  });
}

export function useAdminAuditLogs(filters = {}) {
  const { isAdmin, user } = useAdminAuthState();
  return useQuery({
    queryKey: queryKeys.admin.auditLogs(filters),
    queryFn: () => adminService.getAuditLogs(filters),
    enabled: isAdmin && hasAdminPermission(user, "audit:view"),
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => adminService.createProduct(payload),
    onSuccess: () => {
      invalidateCatalogAndProducts(queryClient);
      toast.success("محصول جدید با موفقیت به کاتالوگ اضافه شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ثبت محصول");
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => adminService.updateProduct(id, payload),
    onSuccess: () => {
      invalidateCatalogAndProducts(queryClient);
      toast.success("تغییرات محصول با موفقیت ذخیره شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در بروزرسانی محصول");
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => adminService.deleteProduct(id),
    onSuccess: () => {
      invalidateCatalogAndProducts(queryClient);
      toast.success("محصول از کاتالوگ حذف شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در حذف محصول");
    },
  });
}

export function useBulkUpdatePricing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items) => adminService.bulkUpdatePricing(items),
    onSuccess: (data) => {
      invalidateCatalogAndProducts(queryClient);
      toast.success(
        `قیمت و موجودی ${data?.updatedCount || 0} کالا با موفقیت در سایت اعمال شد`
      );
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ذخیره گروهی قیمت‌ها");
    },
  });
}

export function useUpdateAdminOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => adminService.updateOrder(id, payload),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      if (order?.id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.orders.detail(order.id) });
      }
      toast.success(`وضعیت سفارش ${order?.id || ""} بروزرسانی شد`);
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در بروزرسانی سفارش");
    },
  });
}

export function useCreateCar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => adminService.createCar(payload),
    onSuccess: () => {
      invalidateCatalogAndProducts(queryClient);
      toast.success("مدل خودروی جدید اضافه شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ثبت مدل خودرو");
    },
  });
}

export function useUpdateCar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => adminService.updateCar(id, payload),
    onSuccess: () => {
      invalidateCatalogAndProducts(queryClient);
      toast.success("مشخصات خودرو بروزرسانی شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ویرایش مدل خودرو");
    },
  });
}

export function useDeleteCar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => adminService.deleteCar(id),
    onSuccess: () => {
      invalidateCatalogAndProducts(queryClient);
      toast.success("مدل خودرو حذف شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در حذف خودرو");
    },
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => adminService.createCategory(payload),
    onSuccess: () => {
      invalidateCatalogAndProducts(queryClient);
      toast.success("دسته‌بندی جدید ایجاد شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ثبت دسته‌بندی");
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => adminService.updateCategory(id, payload),
    onSuccess: () => {
      invalidateCatalogAndProducts(queryClient);
      toast.success("دسته‌بندی بروزرسانی شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ویرایش دسته‌بندی");
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => adminService.deleteCategory(id),
    onSuccess: () => {
      invalidateCatalogAndProducts(queryClient);
      toast.success("دسته‌بندی حذف شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در حذف دسته‌بندی");
    },
  });
}

export function useCreateBrand() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => adminService.createBrand(payload),
    onSuccess: () => {
      invalidateCatalogAndProducts(queryClient);
      toast.success("برند جدید ثبت شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ثبت برند");
    },
  });
}

export function useUpdateBrand() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => adminService.updateBrand(id, payload),
    onSuccess: () => {
      invalidateCatalogAndProducts(queryClient);
      toast.success("برند بروزرسانی شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ویرایش برند");
    },
  });
}

export function useDeleteBrand() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => adminService.deleteBrand(id),
    onSuccess: () => {
      invalidateCatalogAndProducts(queryClient);
      toast.success("برند حذف شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در حذف برند");
    },
  });
}

export function useCreateAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => adminService.createAdmin(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      toast.success("مدیر جدید با موفقیت ایجاد شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ایجاد حساب مدیر");
    },
  });
}

export function useUpdateAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => adminService.updateAdmin(id, payload),
    onSuccess: (updatedAdmin) => {
      const authState = useAuthStore.getState();
      if (authState.user?.id && updatedAdmin?.id === authState.user.id) {
        authState.updateUser({
          fullName: updatedAdmin.fullName,
          username: updatedAdmin.username,
          phone: updatedAdmin.phone,
          adminRole: updatedAdmin.adminRole,
          permissions: updatedAdmin.permissions,
          isActive: updatedAdmin.isActive,
        });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      toast.success("اطلاعات و سطح دسترسی مدیر بروزرسانی شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در بروزرسانی حساب مدیر");
    },
  });
}

export function useDeleteAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => adminService.deleteAdmin(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      toast.success("حساب مدیر حذف شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در حذف حساب مدیر");
    },
  });
}

export function useUpdateCustomerWholesale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => adminService.updateCustomerWholesale(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      toast.success("وضعیت همکاری (B2B) مشتری بروزرسانی شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در تغییر وضعیت همکاری");
    },
  });
}

export function useCreateDiscount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => adminService.createDiscount(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      toast.success("کد تخفیف جدید ایجاد شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ایجاد کد تخفیف");
    },
  });
}

export function useUpdateDiscount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => adminService.updateDiscount(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      toast.success("کد تخفیف بروزرسانی شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ویرایش کد تخفیف");
    },
  });
}

export function useDeleteDiscount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => adminService.deleteDiscount(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      toast.success("کد تخفیف حذف شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در حذف کد تخفیف");
    },
  });
}

export function useApplyCampaignDiscount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => adminService.applyCampaignDiscount(payload),
    onSuccess: (data) => {
      invalidateCatalogAndProducts(queryClient);
      toast.success(
        data?.mode === "clear"
          ? `تخفیف گروهی ${data.affectedCount} کالا حذف شد`
          : `کمپین تخفیف روی ${data?.affectedCount || 0} کالا اعمال شد`
      );
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در اجرای کمپین تخفیف");
    },
  });
}

export function useUpdateAdminReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => adminService.updateReview(id, payload),
    onSuccess: (review) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      if (review?.productSlug) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.products.reviews(review.productSlug),
        });
      }
      toast.success("وضعیت و پاسخ نظر بروزرسانی شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در بروزرسانی نظر");
    },
  });
}

export function useDeleteAdminReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => adminService.deleteReview(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      toast.success("نظر حذف شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در حذف نظر");
    },
  });
}

export function useCreateBanner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => adminService.createBanner(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.catalog.banners });
      toast.success("بنر جدید اضافه شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ایجاد بنر");
    },
  });
}

export function useUpdateBanner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => adminService.updateBanner(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.catalog.banners });
      toast.success("بنر بروزرسانی شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ویرایش بنر");
    },
  });
}

export function useDeleteBanner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => adminService.deleteBanner(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.catalog.banners });
      toast.success("بنر حذف شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در حذف بنر");
    },
  });
}

export function useCreatePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => adminService.createPost(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.blog.all });
      toast.success("مقاله جدید ثبت شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ثبت مقاله");
    },
  });
}

export function useUpdatePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => adminService.updatePost(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.blog.all });
      toast.success("مقاله بروزرسانی شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ویرایش مقاله");
    },
  });
}

export function useDeletePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => adminService.deletePost(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.blog.all });
      toast.success("مقاله حذف شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در حذف مقاله");
    },
  });
}

export function useAdminMedia(filters = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.admin.media(filters),
    queryFn: () => adminService.getMedia(filters),
    ...options,
  });
}

export function useUploadMedia() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => adminService.uploadMedia(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "media"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "auditLogs"] });
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در آپلود تصویر");
    },
  });
}

export function useUpdateMedia() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => adminService.updateMedia(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "media"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "auditLogs"] });
      toast.success("مشخصات تصویر بروزرسانی شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ویرایش مشخصات تصویر");
    },
  });
}

export function useDeleteMedia() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => adminService.deleteMedia(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "media"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "auditLogs"] });
      toast.success("تصویر از کتابخانه رسانه حذف شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در حذف تصویر");
    },
  });
}
