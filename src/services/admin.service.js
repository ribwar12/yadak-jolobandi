import { apiClient } from "./api-client";

export const adminService = {
  getDashboard: () => apiClient.get("/admin/dashboard"),

  getProducts: (filters = {}) => apiClient.get("/admin/products", { params: filters }),
  createProduct: (payload) => apiClient.post("/admin/products", payload),
  updateProduct: (id, payload) =>
    apiClient.patch(`/admin/products/${encodeURIComponent(id)}`, payload),
  deleteProduct: (id) =>
    apiClient.delete(`/admin/products/${encodeURIComponent(id)}`),
  bulkUpdatePricing: (items) =>
    apiClient.patch("/admin/products/bulk-pricing", { items }),

  getOrders: (filters = {}) => apiClient.get("/admin/orders", { params: filters }),
  updateOrder: (id, payload) =>
    apiClient.patch(`/admin/orders/${encodeURIComponent(id)}`, payload),

  createCar: (payload) => apiClient.post("/admin/catalog/cars", payload),
  updateCar: (id, payload) =>
    apiClient.patch(`/admin/catalog/cars/${encodeURIComponent(id)}`, payload),
  deleteCar: (id) =>
    apiClient.delete(`/admin/catalog/cars/${encodeURIComponent(id)}`),

  createCategory: (payload) => apiClient.post("/admin/catalog/categories", payload),
  updateCategory: (id, payload) =>
    apiClient.patch(`/admin/catalog/categories/${encodeURIComponent(id)}`, payload),
  deleteCategory: (id) =>
    apiClient.delete(`/admin/catalog/categories/${encodeURIComponent(id)}`),

  createBrand: (payload) => apiClient.post("/admin/catalog/brands", payload),
  updateBrand: (id, payload) =>
    apiClient.patch(`/admin/catalog/brands/${encodeURIComponent(id)}`, payload),
  deleteBrand: (id) =>
    apiClient.delete(`/admin/catalog/brands/${encodeURIComponent(id)}`),

  getCustomers: (filters = {}) => apiClient.get("/admin/customers", { params: filters }),
  updateCustomerWholesale: (id, payload) =>
    apiClient.patch(`/admin/customers/${encodeURIComponent(id)}/wholesale`, payload),

  getAdmins: (filters = {}) => apiClient.get("/admin/admins", { params: filters }),
  createAdmin: (payload) => apiClient.post("/admin/admins", payload),
  updateAdmin: (id, payload) =>
    apiClient.patch(`/admin/admins/${encodeURIComponent(id)}`, payload),
  deleteAdmin: (id) =>
    apiClient.delete(`/admin/admins/${encodeURIComponent(id)}`),

  getDiscounts: (filters = {}) => apiClient.get("/admin/discounts", { params: filters }),
  createDiscount: (payload) => apiClient.post("/admin/discounts", payload),
  updateDiscount: (id, payload) =>
    apiClient.patch(`/admin/discounts/${encodeURIComponent(id)}`, payload),
  deleteDiscount: (id) =>
    apiClient.delete(`/admin/discounts/${encodeURIComponent(id)}`),
  applyCampaignDiscount: (payload) =>
    apiClient.post("/admin/discounts/campaign", payload),

  getReviews: (filters = {}) => apiClient.get("/admin/reviews", { params: filters }),
  updateReview: (id, payload) =>
    apiClient.patch(`/admin/reviews/${encodeURIComponent(id)}`, payload),
  deleteReview: (id) =>
    apiClient.delete(`/admin/reviews/${encodeURIComponent(id)}`),

  getBanners: () => apiClient.get("/admin/banners"),
  createBanner: (payload) => apiClient.post("/admin/banners", payload),
  updateBanner: (id, payload) =>
    apiClient.patch(`/admin/banners/${encodeURIComponent(id)}`, payload),
  deleteBanner: (id) =>
    apiClient.delete(`/admin/banners/${encodeURIComponent(id)}`),

  getPosts: (filters = {}) => apiClient.get("/admin/blog", { params: filters }),
  createPost: (payload) => apiClient.post("/admin/blog", payload),
  updatePost: (id, payload) =>
    apiClient.patch(`/admin/blog/${encodeURIComponent(id)}`, payload),
  deletePost: (id) =>
    apiClient.delete(`/admin/blog/${encodeURIComponent(id)}`),

  getReports: (filters = {}) => apiClient.get("/admin/reports", { params: filters }),
  getAuditLogs: (filters = {}) => apiClient.get("/admin/audit-logs", { params: filters }),

  getMedia: (filters = {}) => apiClient.get("/admin/media", { params: filters }),
  uploadMedia: (payload) => apiClient.post("/admin/media", payload),
  updateMedia: (id, payload) =>
    apiClient.patch(`/admin/media/${encodeURIComponent(id)}`, payload),
  deleteMedia: (id) =>
    apiClient.delete(`/admin/media/${encodeURIComponent(id)}`),
};
