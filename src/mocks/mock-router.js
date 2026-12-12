import { ApiError } from "@/lib/api-error";
import { simulateNetworkDelay } from "./storage";
import { authHandlers } from "./handlers/auth.handler";
import { catalogHandlers } from "./handlers/catalog.handler";
import { ordersHandlers } from "./handlers/orders.handler";
import { productsHandlers } from "./handlers/products.handler";
import { settingsHandlers } from "./handlers/settings.handler";
import { adminHandlers } from "./handlers/admin.handler";
import { extensionsHandlers } from "./handlers/extensions.handler";

export const mockRouter = {
  async handle({ method = "GET", path = "/", params = {}, body = {}, token = null }) {
    await simulateNetworkDelay(160);

    const upperMethod = method.toUpperCase();
    const cleanPath = path.replace(/^\/api/, "").replace(/\/+$/, "") || "/";

    // 1. Catalog endpoints
    if (upperMethod === "GET" && cleanPath === "/catalog/cars") {
      return catalogHandlers.getCars();
    }
    if (upperMethod === "GET" && cleanPath === "/catalog/categories") {
      return catalogHandlers.getCategories();
    }
    if (upperMethod === "GET" && cleanPath === "/catalog/brands") {
      return catalogHandlers.getBrands();
    }
    if (upperMethod === "GET" && cleanPath === "/catalog/provinces") {
      return catalogHandlers.getProvinces();
    }
    if (upperMethod === "GET" && cleanPath === "/catalog/banners") {
      return extensionsHandlers.getPublicBanners();
    }

    // 2. Products & Reviews & Discounts & Blog (Storefront)
    if (upperMethod === "GET" && cleanPath === "/products") {
      return productsHandlers.getProducts(params, token);
    }
    if (upperMethod === "GET" && cleanPath.startsWith("/products/") && cleanPath.endsWith("/reviews")) {
      const slug = decodeURIComponent(
        cleanPath.slice("/products/".length, -"/reviews".length)
      );
      return extensionsHandlers.getProductReviews(slug);
    }
    if (upperMethod === "POST" && cleanPath.startsWith("/products/") && cleanPath.endsWith("/reviews")) {
      const slug = decodeURIComponent(
        cleanPath.slice("/products/".length, -"/reviews".length)
      );
      return extensionsHandlers.createProductReview(token, slug, body);
    }
    if (upperMethod === "GET" && cleanPath.startsWith("/products/")) {
      const slug = decodeURIComponent(cleanPath.slice("/products/".length));
      return productsHandlers.getProductBySlug(slug, token);
    }
    if (upperMethod === "POST" && cleanPath === "/discounts/validate") {
      return extensionsHandlers.validateDiscount(body);
    }
    if (upperMethod === "GET" && cleanPath === "/blog") {
      return extensionsHandlers.getPublicPosts(params);
    }
    if (upperMethod === "GET" && cleanPath.startsWith("/blog/")) {
      const slug = decodeURIComponent(cleanPath.slice("/blog/".length));
      return extensionsHandlers.getPublicPostBySlug(slug);
    }

    // 3. Settings endpoints
    if (upperMethod === "GET" && cleanPath === "/settings") {
      return settingsHandlers.getSettings();
    }
    if ((upperMethod === "PATCH" || upperMethod === "PUT") && cleanPath === "/settings") {
      return settingsHandlers.updateSettings(token, body);
    }

    // 4. Auth & Profile endpoints
    if (upperMethod === "POST" && cleanPath === "/auth/register") {
      return authHandlers.register(body);
    }
    if (upperMethod === "POST" && cleanPath === "/auth/login") {
      return authHandlers.login(body);
    }
    if (upperMethod === "POST" && cleanPath === "/auth/otp/request") {
      return authHandlers.requestOtp(body);
    }
    if (upperMethod === "POST" && cleanPath === "/auth/otp/verify") {
      return authHandlers.verifyOtp(body);
    }
    if (upperMethod === "GET" && cleanPath === "/me") {
      return authHandlers.getMe(token);
    }
    if (upperMethod === "PATCH" && cleanPath === "/me") {
      return authHandlers.updateMe(token, body);
    }
    if (upperMethod === "GET" && cleanPath === "/me/addresses") {
      return authHandlers.getAddresses(token);
    }
    if (upperMethod === "POST" && cleanPath === "/me/addresses") {
      return authHandlers.addAddress(token, body);
    }
    if (upperMethod === "PATCH" && cleanPath.startsWith("/me/addresses/")) {
      const addrId = decodeURIComponent(cleanPath.slice("/me/addresses/".length));
      return authHandlers.updateAddress(token, addrId, body);
    }
    if (upperMethod === "DELETE" && cleanPath.startsWith("/me/addresses/")) {
      const addrId = decodeURIComponent(cleanPath.slice("/me/addresses/".length));
      return authHandlers.deleteAddress(token, addrId);
    }
    if (upperMethod === "POST" && cleanPath === "/me/change-password") {
      return authHandlers.changePassword(token, body);
    }

    // 5. Orders & Payments endpoints
    if (upperMethod === "POST" && cleanPath === "/orders") {
      return ordersHandlers.createOrder(token, body);
    }
    if (upperMethod === "GET" && cleanPath === "/me/orders") {
      return ordersHandlers.getMyOrders(token);
    }
    if (upperMethod === "POST" && cleanPath === "/orders/track") {
      return ordersHandlers.trackOrder(body);
    }
    if (upperMethod === "GET" && cleanPath.startsWith("/orders/")) {
      const orderId = decodeURIComponent(cleanPath.slice("/orders/".length));
      return ordersHandlers.getOrderById(token, orderId);
    }
    if (upperMethod === "POST" && cleanPath === "/payments/mock/callback") {
      return ordersHandlers.processMockPaymentCallback(token, body);
    }

    // 6. Admin endpoints
    if (upperMethod === "GET" && cleanPath === "/admin/dashboard") {
      return adminHandlers.getDashboard(token);
    }
    if (upperMethod === "GET" && cleanPath === "/admin/products") {
      return adminHandlers.getProducts(token, params);
    }
    if (upperMethod === "POST" && cleanPath === "/admin/products") {
      return adminHandlers.createProduct(token, body);
    }
    if (upperMethod === "PATCH" && cleanPath === "/admin/products/bulk-pricing") {
      return adminHandlers.bulkUpdatePricing(token, body);
    }
    if (upperMethod === "PATCH" && cleanPath.startsWith("/admin/products/")) {
      const productId = decodeURIComponent(cleanPath.slice("/admin/products/".length));
      return adminHandlers.updateProduct(token, productId, body);
    }
    if (upperMethod === "DELETE" && cleanPath.startsWith("/admin/products/")) {
      const productId = decodeURIComponent(cleanPath.slice("/admin/products/".length));
      return adminHandlers.deleteProduct(token, productId);
    }
    if (upperMethod === "GET" && cleanPath === "/admin/orders") {
      return adminHandlers.getOrders(token, params);
    }
    if (upperMethod === "PATCH" && cleanPath.startsWith("/admin/orders/")) {
      const orderId = decodeURIComponent(cleanPath.slice("/admin/orders/".length));
      return adminHandlers.updateOrder(token, orderId, body);
    }
    if (upperMethod === "POST" && cleanPath === "/admin/catalog/cars") {
      return adminHandlers.createCar(token, body);
    }
    if (upperMethod === "PATCH" && cleanPath.startsWith("/admin/catalog/cars/")) {
      const carId = decodeURIComponent(cleanPath.slice("/admin/catalog/cars/".length));
      return adminHandlers.updateCar(token, carId, body);
    }
    if (upperMethod === "DELETE" && cleanPath.startsWith("/admin/catalog/cars/")) {
      const carId = decodeURIComponent(cleanPath.slice("/admin/catalog/cars/".length));
      return adminHandlers.deleteCar(token, carId);
    }
    if (upperMethod === "POST" && cleanPath === "/admin/catalog/categories") {
      return adminHandlers.createCategory(token, body);
    }
    if (upperMethod === "PATCH" && cleanPath.startsWith("/admin/catalog/categories/")) {
      const categoryId = decodeURIComponent(cleanPath.slice("/admin/catalog/categories/".length));
      return adminHandlers.updateCategory(token, categoryId, body);
    }
    if (upperMethod === "DELETE" && cleanPath.startsWith("/admin/catalog/categories/")) {
      const categoryId = decodeURIComponent(cleanPath.slice("/admin/catalog/categories/".length));
      return adminHandlers.deleteCategory(token, categoryId);
    }
    if (upperMethod === "POST" && cleanPath === "/admin/catalog/brands") {
      return adminHandlers.createBrand(token, body);
    }
    if (upperMethod === "PATCH" && cleanPath.startsWith("/admin/catalog/brands/")) {
      const brandId = decodeURIComponent(cleanPath.slice("/admin/catalog/brands/".length));
      return adminHandlers.updateBrand(token, brandId, body);
    }
    if (upperMethod === "DELETE" && cleanPath.startsWith("/admin/catalog/brands/")) {
      const brandId = decodeURIComponent(cleanPath.slice("/admin/catalog/brands/".length));
      return adminHandlers.deleteBrand(token, brandId);
    }
    if (upperMethod === "GET" && cleanPath === "/admin/customers") {
      return adminHandlers.getCustomers(token, params);
    }
    if (upperMethod === "GET" && cleanPath === "/admin/admins") {
      return adminHandlers.getAdmins(token, params);
    }
    if (upperMethod === "POST" && cleanPath === "/admin/admins") {
      return adminHandlers.createAdmin(token, body);
    }
    if (upperMethod === "PATCH" && cleanPath.startsWith("/admin/admins/")) {
      const adminId = decodeURIComponent(cleanPath.slice("/admin/admins/".length));
      return adminHandlers.updateAdmin(token, adminId, body);
    }
    if (upperMethod === "DELETE" && cleanPath.startsWith("/admin/admins/")) {
      const adminId = decodeURIComponent(cleanPath.slice("/admin/admins/".length));
      return adminHandlers.deleteAdmin(token, adminId);
    }
    if (upperMethod === "PATCH" && cleanPath.startsWith("/admin/customers/") && cleanPath.endsWith("/wholesale")) {
      const customerId = decodeURIComponent(
        cleanPath.slice("/admin/customers/".length, -"/wholesale".length)
      );
      return extensionsHandlers.updateCustomerWholesale(token, customerId, body);
    }
    if (upperMethod === "GET" && cleanPath === "/admin/discounts") {
      return extensionsHandlers.getDiscounts(token, params);
    }
    if (upperMethod === "POST" && cleanPath === "/admin/discounts/campaign") {
      return extensionsHandlers.applyCampaignDiscount(token, body);
    }
    if (upperMethod === "POST" && cleanPath === "/admin/discounts") {
      return extensionsHandlers.createDiscount(token, body);
    }
    if (upperMethod === "PATCH" && cleanPath.startsWith("/admin/discounts/")) {
      const discountId = decodeURIComponent(cleanPath.slice("/admin/discounts/".length));
      return extensionsHandlers.updateDiscount(token, discountId, body);
    }
    if (upperMethod === "DELETE" && cleanPath.startsWith("/admin/discounts/")) {
      const discountId = decodeURIComponent(cleanPath.slice("/admin/discounts/".length));
      return extensionsHandlers.deleteDiscount(token, discountId);
    }
    if (upperMethod === "GET" && cleanPath === "/admin/reviews") {
      return extensionsHandlers.getAdminReviews(token, params);
    }
    if (upperMethod === "PATCH" && cleanPath.startsWith("/admin/reviews/")) {
      const reviewId = decodeURIComponent(cleanPath.slice("/admin/reviews/".length));
      return extensionsHandlers.updateAdminReview(token, reviewId, body);
    }
    if (upperMethod === "DELETE" && cleanPath.startsWith("/admin/reviews/")) {
      const reviewId = decodeURIComponent(cleanPath.slice("/admin/reviews/".length));
      return extensionsHandlers.deleteAdminReview(token, reviewId);
    }
    if (upperMethod === "GET" && cleanPath === "/admin/banners") {
      return extensionsHandlers.getAdminBanners(token);
    }
    if (upperMethod === "POST" && cleanPath === "/admin/banners") {
      return extensionsHandlers.createBanner(token, body);
    }
    if (upperMethod === "PATCH" && cleanPath.startsWith("/admin/banners/")) {
      const bannerId = decodeURIComponent(cleanPath.slice("/admin/banners/".length));
      return extensionsHandlers.updateBanner(token, bannerId, body);
    }
    if (upperMethod === "DELETE" && cleanPath.startsWith("/admin/banners/")) {
      const bannerId = decodeURIComponent(cleanPath.slice("/admin/banners/".length));
      return extensionsHandlers.deleteBanner(token, bannerId);
    }
    if (upperMethod === "GET" && cleanPath === "/admin/blog") {
      return extensionsHandlers.getAdminPosts(token, params);
    }
    if (upperMethod === "POST" && cleanPath === "/admin/blog") {
      return extensionsHandlers.createPost(token, body);
    }
    if (upperMethod === "PATCH" && cleanPath.startsWith("/admin/blog/")) {
      const postId = decodeURIComponent(cleanPath.slice("/admin/blog/".length));
      return extensionsHandlers.updatePost(token, postId, body);
    }
    if (upperMethod === "DELETE" && cleanPath.startsWith("/admin/blog/")) {
      const postId = decodeURIComponent(cleanPath.slice("/admin/blog/".length));
      return extensionsHandlers.deletePost(token, postId);
    }
    if (upperMethod === "GET" && cleanPath === "/admin/reports") {
      return extensionsHandlers.getSalesReport(token, params);
    }
    if (upperMethod === "GET" && cleanPath === "/admin/audit-logs") {
      return extensionsHandlers.getAuditLogs(token, params);
    }
    if (upperMethod === "GET" && cleanPath === "/admin/media") {
      return extensionsHandlers.getAdminMedia(token, params);
    }
    if (upperMethod === "POST" && cleanPath === "/admin/media") {
      return extensionsHandlers.uploadMedia(token, body);
    }
    if (upperMethod === "PATCH" && cleanPath.startsWith("/admin/media/")) {
      const mediaId = decodeURIComponent(cleanPath.slice("/admin/media/".length));
      return extensionsHandlers.updateMedia(token, mediaId, body);
    }
    if (upperMethod === "DELETE" && cleanPath.startsWith("/admin/media/")) {
      const mediaId = decodeURIComponent(cleanPath.slice("/admin/media/".length));
      return extensionsHandlers.deleteMedia(token, mediaId);
    }

    throw new ApiError({
      status: 404,
      code: "ROUTE_NOT_FOUND",
      message: `مسیر درخواستی یافت نشد: ${upperMethod} ${cleanPath}`,
    });
  },
};
