"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/lib/query-keys";
import { adminService } from "@/services/admin.service";
import { useAuthStore } from "@/store/use-auth-store";

function useIsAdmin() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const role = useAuthStore((s) => s.user?.role);
  return isAuthenticated && role === "admin";
}

function invalidateCatalogAndProducts(queryClient) {
  queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.catalog.cars });
  queryClient.invalidateQueries({ queryKey: queryKeys.catalog.categories });
  queryClient.invalidateQueries({ queryKey: queryKeys.catalog.brands });
}

export function useAdminDashboard() {
  const isAdmin = useIsAdmin();
  return useQuery({
    queryKey: queryKeys.admin.dashboard,
    queryFn: () => adminService.getDashboard(),
    enabled: isAdmin,
  });
}

export function useAdminProducts(filters = {}) {
  const isAdmin = useIsAdmin();
  return useQuery({
    queryKey: queryKeys.admin.products(filters),
    queryFn: () => adminService.getProducts(filters),
    enabled: isAdmin,
  });
}

export function useAdminOrders(filters = {}) {
  const isAdmin = useIsAdmin();
  return useQuery({
    queryKey: queryKeys.admin.orders(filters),
    queryFn: () => adminService.getOrders(filters),
    enabled: isAdmin,
  });
}

export function useAdminCustomers(filters = {}) {
  const isAdmin = useIsAdmin();
  return useQuery({
    queryKey: queryKeys.admin.customers(filters),
    queryFn: () => adminService.getCustomers(filters),
    enabled: isAdmin,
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
