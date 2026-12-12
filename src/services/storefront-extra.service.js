import { apiClient } from "./api-client";

export const storefrontExtraService = {
  getBanners: () => apiClient.get("/catalog/banners"),
  validateDiscount: (payload) => apiClient.post("/discounts/validate", payload),
  getProductReviews: (slug) =>
    apiClient.get(`/products/${encodeURIComponent(slug)}/reviews`),
  createProductReview: (slug, payload) =>
    apiClient.post(`/products/${encodeURIComponent(slug)}/reviews`, payload),
  getPosts: (filters = {}) => apiClient.get("/blog", { params: filters }),
  getPostBySlug: (slug) => apiClient.get(`/blog/${encodeURIComponent(slug)}`),
};
