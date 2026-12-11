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

  getAdmins: (filters = {}) => apiClient.get("/admin/admins", { params: filters }),
  createAdmin: (payload) => apiClient.post("/admin/admins", payload),
  updateAdmin: (id, payload) =>
    apiClient.patch(`/admin/admins/${encodeURIComponent(id)}`, payload),
  deleteAdmin: (id) =>
    apiClient.delete(`/admin/admins/${encodeURIComponent(id)}`),
};
