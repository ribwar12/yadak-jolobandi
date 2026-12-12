"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/lib/query-keys";
import { storefrontExtraService } from "@/services/storefront-extra.service";

export function useBanners() {
  return useQuery({
    queryKey: queryKeys.catalog.banners,
    queryFn: () => storefrontExtraService.getBanners(),
  });
}

export function useValidateCoupon() {
  return useMutation({
    mutationFn: (payload) => storefrontExtraService.validateDiscount(payload),
    onError: (err) => {
      toast.error(err?.message || "کد تخفیف معتبر نیست");
    },
  });
}

export function useProductReviews(slug) {
  return useQuery({
    queryKey: queryKeys.products.reviews(slug),
    queryFn: () => storefrontExtraService.getProductReviews(slug),
    enabled: Boolean(slug),
  });
}

export function useCreateProductReview(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => storefrontExtraService.createProductReview(slug, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      toast.success("نظر شما ثبت شد و پس از تایید مدیریت در صفحه محصول نمایش داده می‌شود");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ثبت نظر");
    },
  });
}

export function useBlogPosts(filters = {}) {
  return useQuery({
    queryKey: queryKeys.blog.list(filters),
    queryFn: () => storefrontExtraService.getPosts(filters),
  });
}

export function useBlogPostDetail(slug) {
  return useQuery({
    queryKey: queryKeys.blog.detail(slug),
    queryFn: () => storefrontExtraService.getPostBySlug(slug),
    enabled: Boolean(slug),
  });
}
