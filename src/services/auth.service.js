import { apiClient } from "./api-client";

export const authService = {
  register: (payload) => apiClient.post("/auth/register", payload),
  login: (payload) => apiClient.post("/auth/login", payload),
  adminRequestOtp: (payload) => apiClient.post("/admin/auth/otp/request", payload),
  adminVerifyOtp: (payload) => apiClient.post("/admin/auth/otp/verify", payload),
  adminLogin: (payload) => apiClient.post("/admin/auth/login", payload),
  requestOtp: (payload) => apiClient.post("/auth/otp/request", payload),
  verifyOtp: (payload) => apiClient.post("/auth/otp/verify", payload),
  requestPasswordReset: (payload) =>
    apiClient.post("/auth/password-reset/request", payload),
  verifyPasswordResetOtp: (payload) =>
    apiClient.post("/auth/password-reset/verify", payload),
  confirmPasswordReset: (payload) =>
    apiClient.post("/auth/password-reset/confirm", payload),
  getProfile: () => apiClient.get("/me"),
  updateProfile: (payload) => apiClient.patch("/me", payload),
  getAddresses: () => apiClient.get("/me/addresses"),
  addAddress: (payload) => apiClient.post("/me/addresses", payload),
  updateAddress: (id, payload) =>
    apiClient.patch(`/me/addresses/${encodeURIComponent(id)}`, payload),
  deleteAddress: (id) =>
    apiClient.delete(`/me/addresses/${encodeURIComponent(id)}`),
  changePassword: (payload) => apiClient.post("/me/change-password", payload),
};
