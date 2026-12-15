import {
  ADMIN_ROLE_PRESETS,
  ALL_ADMIN_PERMISSION_KEYS,
  getUserPermissions,
} from "@/lib/admin-permissions";
import { ApiError } from "@/lib/api-error";
import { getOrderStatusHistory, ORDER_STATUS_META } from "@/lib/order-status";
import { toEnglishDigits } from "@/lib/utils";
import { getCollection, setCollection } from "../storage";
import { appendAuditLog } from "./audit.helper";
import { requireAdminPermission, requireAnyAdminPermission } from "./auth.handler";

function normalizeSizeOptions(input) {
  if (!Array.isArray(input)) return [];
  const unique = new Set();
  for (const item of input) {
    const clean = toEnglishDigits((item || "").toString()).trim();
    if (clean) unique.add(clean);
  }
  return Array.from(unique);
}

function enrichProduct(product, { categories, brands, cars }) {
  const category = categories.find((c) => c.id === product.categoryId) || null;
  const brand = brands.find((b) => b.id === product.brandId) || null;
  const compatibleCars = (product.compatibleCarIds || [])
    .map((id) => cars.find((c) => c.id === id))
    .filter(Boolean);

  const effectivePrice =
    product.discountPrice && product.discountPrice < product.price
      ? product.discountPrice
      : product.price;

  const discountPercent =
    product.discountPrice && product.discountPrice < product.price
      ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
      : 0;

  return {
    ...product,
    effectivePrice,
    discountPercent,
    category: category ? { id: category.id, name: category.name, slug: category.slug } : null,
    brand: brand
      ? {
          id: brand.id,
          name: brand.name,
          slug: brand.slug,
          country: brand.country,
          isOriginalCompany: brand.isOriginalCompany,
        }
      : null,
    compatibleCars,
  };
}

function normalizeSlug(raw, fallbackPrefix = "item") {
  const cleaned = toEnglishDigits(raw || "")
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function parsePositiveInt(value, fallback = null) {
  if (value === null || value === undefined || value === "") return fallback;
  const num = Number(toEnglishDigits(value));
  if (!Number.isFinite(num)) return NaN;
  return Math.round(num);
}

function formatShortFaDate(dateObj) {
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      day: "numeric",
      month: "short",
    }).format(dateObj);
  } catch {
    return dateObj.toISOString().slice(5, 10);
  }
}

function buildBucketSeries(paidOrders, anchorEndTs, count, spanDays) {
  const dayMs = 24 * 60 * 60 * 1000;
  const spanMs = spanDays * dayMs;
  const series = [];

  for (let idx = count - 1; idx >= 0; idx -= 1) {
    const endTs = anchorEndTs - idx * spanMs;
    const startTs = endTs - spanMs + 1;
    const d = new Date(endTs);
    let revenue = 0;
    let ordersCount = 0;

    paidOrders.forEach((o) => {
      const ts = new Date(o.createdAt).getTime();
      if (ts >= startTs && ts <= endTs) {
        revenue += Number(o.payableAmount) || 0;
        ordersCount += 1;
      }
    });

    series.push({
      key: `${d.toISOString().slice(0, 10)}_${spanDays}_${idx}`,
      label: formatShortFaDate(d),
      revenue,
      ordersCount,
    });
  }

  return series;
}

function buildSalesTrend(paidOrders = []) {
  const validDates = paidOrders
    .map((o) => new Date(o.createdAt).getTime())
    .filter((ts) => Number.isFinite(ts));

  const anchorTs = validDates.length > 0 ? Math.max(...validDates) : Date.now();
  const anchorDay = new Date(anchorTs);
  anchorDay.setHours(23, 59, 59, 999);
  const anchorEndTs = anchorDay.getTime();

  return {
    days7: buildBucketSeries(paidOrders, anchorEndTs, 7, 1),
    days30: buildBucketSeries(paidOrders, anchorEndTs, 10, 3),
  };
}

export const adminHandlers = {
  getDashboard(token) {
    requireAdminPermission(token, "dashboard:view");

    const rawProducts = getCollection("products") || [];
    const categories = getCollection("categories") || [];
    const brands = getCollection("brands") || [];
    const cars = getCollection("cars") || [];
    const carFamilies = getCollection("carFamilies") || [];
    const orders = getCollection("orders") || [];
    const settings = getCollection("settings") || {};
    const reviews = getCollection("reviews") || [];
    const auditLogs = getCollection("auditLogs") || [];
    const users = getCollection("users") || [];

    const enrichedProducts = rawProducts.map((p) =>
      enrichProduct(p, { categories, brands, cars })
    );

    const paidOrders = orders.filter(
      (o) => o.paymentStatus === "paid" && o.status !== "cancelled"
    );
    const totalRevenue = paidOrders.reduce(
      (sum, o) => sum + (Number(o.payableAmount) || 0),
      0
    );
    const avgOrderValue =
      paidOrders.length > 0 ? Math.round(totalRevenue / paidOrders.length) : 0;

    const processingOrders = orders.filter((o) => o.status === "processing");
    const pendingPaymentCount = orders.filter(
      (o) => o.status === "pending_payment"
    ).length;
    const urgentCourierCount = processingOrders.filter(
      (o) => o.shippingMethod === "courier"
    ).length;

    const lowStockProducts = enrichedProducts
      .filter((p) => p.stock <= 5)
      .sort((a, b) => a.stock - b.stock);

    const outOfStockCount = enrichedProducts.filter((p) => p.stock <= 0).length;
    const activeProductsCount = enrichedProducts.filter(
      (p) => p.isActive !== false
    ).length;

    const urgentOrders = orders
      .filter((o) => o.status === "processing" || o.status === "pending_payment")
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10)
      .map((order) => {
        const firstProductId = order.items?.[0]?.productId;
        const matchedProd = enrichedProducts.find((p) => p.id === firstProductId);
        const primaryCarName = matchedProd?.compatibleCars?.[0]?.name || null;
        return {
          ...order,
          primaryCarName,
        };
      });

    const familySalesRaw = carFamilies.map((fam) => {
      const famCarIds = fam.models.map((m) => m.id);
      const salesCount = rawProducts
        .filter(
          (p) =>
            Array.isArray(p.compatibleCarIds) &&
            p.compatibleCarIds.some((id) => famCarIds.includes(id))
        )
        .reduce((sum, p) => sum + (Number(p.salesCount) || 0), 0);
      return {
        id: fam.id,
        name: fam.name,
        salesCount,
      };
    });

    const totalFamilySales = familySalesRaw.reduce((sum, f) => sum + f.salesCount, 0);
    const salesByCarFamily = familySalesRaw
      .map((f) => ({
        ...f,
        sharePercent:
          totalFamilySales > 0
            ? Math.round((f.salesCount / totalFamilySales) * 100)
            : 0,
      }))
      .sort((a, b) => b.salesCount - a.salesCount);

    const salesTrend = buildSalesTrend(paidOrders);
    const recentAuditLogs = [...auditLogs]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 6);

    return {
      kpis: {
        totalRevenue,
        avgOrderValue,
        paidOrdersCount: paidOrders.length,
        pendingProcessingCount: processingOrders.length,
        pendingPaymentCount,
        urgentCourierCount,
        lowStockCount: lowStockProducts.length,
        outOfStockCount,
        totalProductsCount: enrichedProducts.length,
        activeProductsCount,
        pendingReviewsCount: reviews.filter((r) => r.status === "pending").length,
        priceUpdateMode: Boolean(settings.priceUpdateMode),
      },
      urgentOrders,
      lowStockProducts: lowStockProducts.slice(0, 10),
      salesByCarFamily,
      salesTrend,
      recentAuditLogs,
    };
  },

  getProducts(token, params = {}) {
    requireAnyAdminPermission(token, ["products:manage", "pricing:manage"]);

    const rawProducts = getCollection("products") || [];
    const categories = getCollection("categories") || [];
    const brands = getCollection("brands") || [];
    const cars = getCollection("cars") || [];
    const carFamilies = getCollection("carFamilies") || [];

    const includeInactive =
      params.includeInactive !== false && params.includeInactive !== "false";

    let list = rawProducts
      .filter((p) => (includeInactive ? true : p.isActive !== false))
      .map((p) => enrichProduct(p, { categories, brands, cars }));

    const q = (params.q || params.search || "").toString().trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.brand?.name || "").toLowerCase().includes(q) ||
          (p.category?.name || "").toLowerCase().includes(q)
      );
    }

    const carFilter = (params.car || params.carId || "").toString().trim();
    if (carFilter && carFilter !== "all") {
      const family = carFamilies.find((f) => f.id === carFilter || f.slug === carFilter);
      if (family) {
        const familyModelIds = family.models.map((m) => m.id);
        list = list.filter((p) =>
          p.compatibleCarIds.some((id) => familyModelIds.includes(id))
        );
      } else {
        const matchedCar = cars.find((c) => c.id === carFilter || c.slug === carFilter);
        const targetCarId = matchedCar ? matchedCar.id : carFilter;
        list = list.filter((p) => p.compatibleCarIds.includes(targetCarId));
      }
    }

    const categoryParam = (params.category || params.categoryId || "").toString().trim();
    if (categoryParam && categoryParam !== "all") {
      const tokens = categoryParam.split(",").map((s) => s.trim()).filter(Boolean);
      const matchedCatIds = categories
        .filter((c) => tokens.includes(c.id) || tokens.includes(c.slug))
        .map((c) => c.id);
      list = list.filter(
        (p) => matchedCatIds.includes(p.categoryId) || tokens.includes(p.categoryId)
      );
    }

    const brandParam = (params.brand || params.brandId || "").toString().trim();
    if (brandParam && brandParam !== "all") {
      const tokens = brandParam.split(",").map((s) => s.trim()).filter(Boolean);
      const matchedBrandIds = brands
        .filter((b) => tokens.includes(b.id) || tokens.includes(b.slug))
        .map((b) => b.id);
      list = list.filter(
        (p) => matchedBrandIds.includes(p.brandId) || tokens.includes(p.brandId)
      );
    }

    if (params.onlyBundles === true || params.onlyBundles === "true") {
      list = list.filter((p) => p.isBundle === true);
    }

    const stockStatus = (params.stockStatus || "all").toString();
    if (stockStatus === "in_stock") {
      list = list.filter((p) => p.stock > 5);
    } else if (stockStatus === "low") {
      list = list.filter((p) => p.stock > 0 && p.stock <= 5);
    } else if (stockStatus === "out") {
      list = list.filter((p) => p.stock <= 0);
    } else if (stockStatus === "critical") {
      list = list.filter((p) => p.stock <= 5);
    }

    const isActiveParam = (params.isActive || "all").toString();
    if (isActiveParam === "true") {
      list = list.filter((p) => p.isActive !== false);
    } else if (isActiveParam === "false") {
      list = list.filter((p) => p.isActive === false);
    }

    const sort = (params.sort || "newest").toString();
    list.sort((a, b) => {
      if (sort === "price_asc") return a.effectivePrice - b.effectivePrice;
      if (sort === "price_desc") return b.effectivePrice - a.effectivePrice;
      if (sort === "stock_asc") return a.stock - b.stock;
      if (sort === "bestselling") return (b.salesCount || 0) - (a.salesCount || 0);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    const total = list.length;
    const page = Math.max(1, Number(params.page) || 1);
    const pageSize = Math.min(200, Math.max(1, Number(params.pageSize) || 25));
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const startIndex = (page - 1) * pageSize;
    const items = list.slice(startIndex, startIndex + pageSize);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages,
    };
  },

  createProduct(token, body = {}) {
    const admin = requireAdminPermission(token, "products:manage");

    const products = getCollection("products") || [];
    const categories = getCollection("categories") || [];
    const brands = getCollection("brands") || [];
    const cars = getCollection("cars") || [];

    const title = (body.title || "").toString().trim();
    const sku = toEnglishDigits(body.sku || "").trim().toUpperCase();
    const slug = normalizeSlug(body.slug || sku || title, "part");
    const price = parsePositiveInt(body.price, 0);
    const discountPrice = parsePositiveInt(body.discountPrice, null);
    const stock = parsePositiveInt(body.stock, 0);

    if (title.length < 3) {
      throw new ApiError({
        status: 400,
        code: "INVALID_TITLE",
        message: "عنوان قطعه باید حداقل ۳ کاراکتر باشد",
      });
    }

    if (!sku) {
      throw new ApiError({
        status: 400,
        code: "INVALID_SKU",
        message: "کد فنی (SKU) الزامی است",
      });
    }

    if (products.some((p) => p.sku.toUpperCase() === sku)) {
      throw new ApiError({
        status: 409,
        code: "DUPLICATE_SKU",
        message: "کالایی با این کد فنی (SKU) قبلاً ثبت شده است",
      });
    }

    if (products.some((p) => p.slug.toLowerCase() === slug.toLowerCase())) {
      throw new ApiError({
        status: 409,
        code: "DUPLICATE_SLUG",
        message: "این نشانی (Slug) قبلاً برای محصول دیگری استفاده شده است",
      });
    }

    if (!Number.isFinite(price) || price <= 0) {
      throw new ApiError({
        status: 400,
        code: "INVALID_PRICE",
        message: "قیمت اصلی باید عددی بزرگ‌تر از صفر باشد",
      });
    }

    if (
      discountPrice !== null &&
      (!Number.isFinite(discountPrice) || discountPrice <= 0 || discountPrice >= price)
    ) {
      throw new ApiError({
        status: 400,
        code: "INVALID_DISCOUNT_PRICE",
        message: "قیمت با تخفیف باید کمتر از قیمت اصلی و بزرگ‌تر از صفر باشد",
      });
    }

    if (!Number.isFinite(stock) || stock < 0) {
      throw new ApiError({
        status: 400,
        code: "INVALID_STOCK",
        message: "موجودی انبار نمی‌تواند منفی باشد",
      });
    }

    const compatibleCarIds = Array.isArray(body.compatibleCarIds)
      ? body.compatibleCarIds.filter(Boolean)
      : [];

    if (compatibleCarIds.length === 0) {
      throw new ApiError({
        status: 400,
        code: "MISSING_COMPATIBLE_CARS",
        message: "حداقل یک خودروی سازگار باید انتخاب شود",
      });
    }

    const isBundle = Boolean(body.isBundle);
    const bundleItems = isBundle
      ? (Array.isArray(body.bundleItems) ? body.bundleItems : [])
          .map((item) => item.toString().trim())
          .filter(Boolean)
      : [];

    const specifications = (Array.isArray(body.specifications) ? body.specifications : [])
      .map((s) => ({
        label: (s?.label || "").toString().trim(),
        value: (s?.value || "").toString().trim(),
      }))
      .filter((s) => s.label && s.value);

    const images =
      Array.isArray(body.images) && body.images.length > 0
        ? body.images.map((i) => i.toString().trim()).filter(Boolean)
        : ["/images/products/suspension-pack.svg"];
    const sizeOptions = normalizeSizeOptions(body.sizeOptions);

    const newProduct = {
      id: `prod_${Date.now()}`,
      title,
      slug,
      sku,
      categoryId: body.categoryId,
      brandId: body.brandId,
      compatibleCarIds,
      price,
      discountPrice,
      stock,
      isBundle,
      bundleItems,
      warranty: (body.warranty || "۱۲ ماه ضمانت کتبی تعویض").toString().trim(),
      position: (body.position || "محور جلو").toString().trim(),
      sizeOptions,
      images,
      specifications,
      isFeatured: Boolean(body.isFeatured),
      isActive: body.isActive !== false,
      salesCount: 0,
      createdAt: new Date().toISOString(),
    };

    products.unshift(newProduct);
    setCollection("products", products);

    appendAuditLog(admin, {
      action: "create",
      entity: "product",
      entityId: newProduct.id,
      summary: `افزودن محصول جدید: ${newProduct.title} (${newProduct.sku})`,
    });

    return enrichProduct(newProduct, { categories, brands, cars });
  },

  updateProduct(token, productId, body = {}) {
    const admin = requireAdminPermission(token, "products:manage");

    const products = getCollection("products") || [];
    const categories = getCollection("categories") || [];
    const brands = getCollection("brands") || [];
    const cars = getCollection("cars") || [];

    const idx = products.findIndex((p) => p.id === productId);
    if (idx === -1) {
      throw new ApiError({
        status: 404,
        code: "PRODUCT_NOT_FOUND",
        message: "محصول مورد نظر یافت نشد",
      });
    }

    const current = products[idx];
    const nextTitle =
      body.title !== undefined ? body.title.toString().trim() : current.title;
    const nextSku =
      body.sku !== undefined
        ? toEnglishDigits(body.sku).trim().toUpperCase()
        : current.sku;
    const nextSlug =
      body.slug !== undefined
        ? normalizeSlug(body.slug, "part")
        : current.slug;
    const nextPrice =
      body.price !== undefined ? parsePositiveInt(body.price, 0) : current.price;
    const nextDiscountPrice =
      body.discountPrice !== undefined
        ? parsePositiveInt(body.discountPrice, null)
        : current.discountPrice;
    const nextStock =
      body.stock !== undefined ? parsePositiveInt(body.stock, 0) : current.stock;

    if (nextTitle.length < 3) {
      throw new ApiError({
        status: 400,
        code: "INVALID_TITLE",
        message: "عنوان قطعه باید حداقل ۳ کاراکتر باشد",
      });
    }

    if (!nextSku) {
      throw new ApiError({
        status: 400,
        code: "INVALID_SKU",
        message: "کد فنی (SKU) الزامی است",
      });
    }

    if (
      products.some(
        (p) => p.id !== productId && p.sku.toUpperCase() === nextSku
      )
    ) {
      throw new ApiError({
        status: 409,
        code: "DUPLICATE_SKU",
        message: "کالای دیگری با این کد فنی (SKU) وجود دارد",
      });
    }

    if (
      products.some(
        (p) => p.id !== productId && p.slug.toLowerCase() === nextSlug.toLowerCase()
      )
    ) {
      throw new ApiError({
        status: 409,
        code: "DUPLICATE_SLUG",
        message: "این نشانی (Slug) قبلاً برای کالای دیگری ثبت شده است",
      });
    }

    if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
      throw new ApiError({
        status: 400,
        code: "INVALID_PRICE",
        message: "قیمت اصلی باید عددی بزرگ‌تر از صفر باشد",
      });
    }

    if (
      nextDiscountPrice !== null &&
      (!Number.isFinite(nextDiscountPrice) ||
        nextDiscountPrice <= 0 ||
        nextDiscountPrice >= nextPrice)
    ) {
      throw new ApiError({
        status: 400,
        code: "INVALID_DISCOUNT_PRICE",
        message: "قیمت با تخفیف باید کمتر از قیمت اصلی باشد",
      });
    }

    if (!Number.isFinite(nextStock) || nextStock < 0) {
      throw new ApiError({
        status: 400,
        code: "INVALID_STOCK",
        message: "موجودی انبار نمی‌تواند منفی باشد",
      });
    }

    const nextCompatibleCarIds =
      body.compatibleCarIds !== undefined
        ? (Array.isArray(body.compatibleCarIds) ? body.compatibleCarIds : []).filter(Boolean)
        : current.compatibleCarIds;

    if (nextCompatibleCarIds.length === 0) {
      throw new ApiError({
        status: 400,
        code: "MISSING_COMPATIBLE_CARS",
        message: "حداقل یک خودروی سازگار باید انتخاب شود",
      });
    }

    const nextIsBundle =
      body.isBundle !== undefined ? Boolean(body.isBundle) : current.isBundle;

    const nextBundleItems =
      body.bundleItems !== undefined
        ? nextIsBundle
          ? (Array.isArray(body.bundleItems) ? body.bundleItems : [])
              .map((i) => i.toString().trim())
              .filter(Boolean)
          : []
        : nextIsBundle
        ? current.bundleItems || []
        : [];

    const nextSpecifications =
      body.specifications !== undefined
        ? (Array.isArray(body.specifications) ? body.specifications : [])
            .map((s) => ({
              label: (s?.label || "").toString().trim(),
              value: (s?.value || "").toString().trim(),
            }))
            .filter((s) => s.label && s.value)
        : current.specifications || [];

    const nextImages =
      body.images !== undefined
        ? Array.isArray(body.images) && body.images.length > 0
          ? body.images.map((i) => i.toString().trim()).filter(Boolean)
          : current.images
        : current.images;

    const nextSizeOptions =
      body.sizeOptions !== undefined
        ? normalizeSizeOptions(body.sizeOptions)
        : current.sizeOptions || [];

    const updated = {
      ...current,
      title: nextTitle,
      slug: nextSlug,
      sku: nextSku,
      categoryId: body.categoryId !== undefined ? body.categoryId : current.categoryId,
      brandId: body.brandId !== undefined ? body.brandId : current.brandId,
      compatibleCarIds: nextCompatibleCarIds,
      price: nextPrice,
      discountPrice: nextDiscountPrice,
      stock: nextStock,
      isBundle: nextIsBundle,
      bundleItems: nextBundleItems,
      warranty:
        body.warranty !== undefined ? body.warranty.toString().trim() : current.warranty,
      position:
        body.position !== undefined ? body.position.toString().trim() : current.position,
      sizeOptions: nextSizeOptions,
      images: nextImages,
      specifications: nextSpecifications,
      isFeatured:
        body.isFeatured !== undefined ? Boolean(body.isFeatured) : current.isFeatured,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : current.isActive,
      updatedAt: new Date().toISOString(),
    };

    products[idx] = updated;
    setCollection("products", products);

    appendAuditLog(admin, {
      action: "update",
      entity: "product",
      entityId: productId,
      summary: `ویرایش مشخصات محصول: ${updated.title}`,
    });

    return enrichProduct(updated, { categories, brands, cars });
  },

  deleteProduct(token, productId) {
    const admin = requireAdminPermission(token, "products:manage");

    const products = getCollection("products") || [];
    const target = products.find((p) => p.id === productId);
    if (!target) {
      throw new ApiError({
        status: 404,
        code: "PRODUCT_NOT_FOUND",
        message: "محصول مورد نظر یافت نشد",
      });
    }

    const next = products.filter((p) => p.id !== productId);
    setCollection("products", next);

    appendAuditLog(admin, {
      action: "delete",
      entity: "product",
      entityId: productId,
      summary: `حذف محصول: ${target.title} (${target.sku})`,
    });

    return { deletedId: productId };
  },

  bulkUpdatePricing(token, body = {}) {
    const admin = requireAdminPermission(token, "pricing:manage");

    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0) {
      throw new ApiError({
        status: 400,
        code: "EMPTY_BULK_UPDATE",
        message: "هیچ تغییری برای ذخیره ارسال نشده است",
      });
    }

    const products = getCollection("products") || [];
    const categories = getCollection("categories") || [];
    const brands = getCollection("brands") || [];
    const cars = getCollection("cars") || [];

    const validatedPatches = new Map();

    for (const entry of items) {
      const target = products.find((p) => p.id === entry.id);
      if (!target) {
        throw new ApiError({
          status: 404,
          code: "PRODUCT_NOT_FOUND",
          message: `کالا با شناسه ${entry.id} یافت نشد`,
        });
      }

      const nextPrice =
        entry.price !== undefined ? parsePositiveInt(entry.price, 0) : target.price;
      const nextDiscountPrice =
        entry.discountPrice !== undefined
          ? parsePositiveInt(entry.discountPrice, null)
          : target.discountPrice;
      const nextStock =
        entry.stock !== undefined ? parsePositiveInt(entry.stock, 0) : target.stock;
      const nextIsActive =
        entry.isActive !== undefined ? Boolean(entry.isActive) : target.isActive;

      if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
        throw new ApiError({
          status: 400,
          code: "INVALID_PRICE",
          message: `قیمت اصلی نامعتبر برای «${target.title}»`,
        });
      }

      if (
        nextDiscountPrice !== null &&
        (!Number.isFinite(nextDiscountPrice) ||
          nextDiscountPrice <= 0 ||
          nextDiscountPrice >= nextPrice)
      ) {
        throw new ApiError({
          status: 400,
          code: "INVALID_DISCOUNT_PRICE",
          message: `قیمت تخفیف‌خورده باید کمتر از قیمت اصلی باشد («${target.title}»)`,
        });
      }

      if (!Number.isFinite(nextStock) || nextStock < 0) {
        throw new ApiError({
          status: 400,
          code: "INVALID_STOCK",
          message: `موجودی انبار نامعتبر برای «${target.title}»`,
        });
      }

      validatedPatches.set(target.id, {
        price: nextPrice,
        discountPrice: nextDiscountPrice,
        stock: nextStock,
        isActive: nextIsActive,
        updatedAt: new Date().toISOString(),
      });
    }

    const updatedItems = [];
    const nextProducts = products.map((p) => {
      const patch = validatedPatches.get(p.id);
      if (!patch) return p;
      const merged = { ...p, ...patch };
      updatedItems.push(enrichProduct(merged, { categories, brands, cars }));
      return merged;
    });

    setCollection("products", nextProducts);

    appendAuditLog(admin, {
      action: "bulk_update",
      entity: "product",
      summary: `بروزرسانی انبار و قیمت برای ${updatedItems.length} کالا`,
      details: { updatedCount: updatedItems.length },
    });

    return {
      updatedCount: updatedItems.length,
      items: updatedItems,
    };
  },

  getOrders(token, params = {}) {
    requireAdminPermission(token, "orders:manage");

    const allOrders = (getCollection("orders") || []).sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    const counts = {
      all: allOrders.length,
      pending_payment: allOrders.filter((o) => o.status === "pending_payment").length,
      processing: allOrders.filter((o) => o.status === "processing").length,
      shipped: allOrders.filter((o) => o.status === "shipped").length,
      delivered: allOrders.filter((o) => o.status === "delivered").length,
      cancelled: allOrders.filter((o) => o.status === "cancelled").length,
    };

    let list = [...allOrders];

    const status = (params.status || "all").toString();
    if (status && status !== "all") {
      list = list.filter((o) => o.status === status);
    }

    const shippingMethod = (params.shippingMethod || "all").toString();
    if (shippingMethod && shippingMethod !== "all") {
      list = list.filter((o) => o.shippingMethod === shippingMethod);
    }

    const q = toEnglishDigits(params.q || "").trim().toLowerCase();
    if (q) {
      list = list.filter((o) => {
        const idMatch = (o.id || "").toLowerCase().includes(q);
        const nameMatch = (o.customer?.fullName || "").toLowerCase().includes(q);
        const phoneMatch = toEnglishDigits(o.customer?.phone || "").includes(q);
        const trackingMatch = toEnglishDigits(o.postalTrackingCode || "").includes(q);
        return idMatch || nameMatch || phoneMatch || trackingMatch;
      });
    }

    const total = list.length;
    const page = Math.max(1, Number(params.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(params.pageSize) || 20));
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const startIndex = (page - 1) * pageSize;
    const items = list.slice(startIndex, startIndex + pageSize);

    return {
      items,
      counts,
      total,
      page,
      pageSize,
      totalPages,
    };
  },

  updateOrder(token, orderId, body = {}) {
    const admin = requireAdminPermission(token, "orders:manage");

    const orders = getCollection("orders") || [];
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) {
      throw new ApiError({
        status: 404,
        code: "ORDER_NOT_FOUND",
        message: "سفارش مورد نظر یافت نشد",
      });
    }

    const current = orders[idx];
    const nextStatus = body.status !== undefined ? body.status : current.status;

    if (!Object.prototype.hasOwnProperty.call(ORDER_STATUS_META, nextStatus)) {
      throw new ApiError({
        status: 400,
        code: "INVALID_ORDER_STATUS",
        message: "وضعیت انتخاب‌شده معتبر نیست",
      });
    }

    let stockRestored = Boolean(current.stockRestored);
    if (
      nextStatus === "cancelled" &&
      body.restoreStock === true &&
      current.paymentStatus === "paid" &&
      !stockRestored
    ) {
      const products = getCollection("products") || [];
      for (const item of current.items || []) {
        const pIdx = products.findIndex((p) => p.id === item.productId);
        if (pIdx !== -1) {
          products[pIdx].stock = (Number(products[pIdx].stock) || 0) + (Number(item.quantity) || 0);
        }
      }
      setCollection("products", products);
      stockRestored = true;
    }

    const nextTrackingCode =
      body.postalTrackingCode !== undefined
        ? toEnglishDigits(body.postalTrackingCode || "").trim() || null
        : current.postalTrackingCode;

    if (nextTrackingCode !== null && !/^\d{5}$/.test(nextTrackingCode)) {
      throw new ApiError({
        status: 400,
        code: "INVALID_TRACKING_CODE",
        message: "کد رهگیری مرسوله باید دقیقاً ۵ رقم باشد",
      });
    }

    const nowIso = new Date().toISOString();
    const liveStatusNote = (body.liveStatusNote || "").toString().trim();
    const actorName = admin.fullName || admin.username || "مدیر";
    let nextPaymentStatus = current.paymentStatus;
    let nextPaidAt = current.paidAt || null;
    const nextHistory = [...getOrderStatusHistory(current)];

    if (
      nextStatus !== "pending_payment" &&
      nextStatus !== "cancelled" &&
      current.paymentStatus === "pending"
    ) {
      nextPaymentStatus = "paid";
      nextPaidAt = nextPaidAt || nowIso;
      if (!nextHistory.some((evt) => evt.stepKey === "paid")) {
        nextHistory.push({
          id: `evt_${Date.now()}_paid`,
          status: nextStatus,
          stepKey: "paid",
          title: "تایید پرداخت سفارش",
          note: "پرداخت سفارش توسط مدیریت تایید شد.",
          actor: actorName,
          at: nextPaidAt,
        });
      }
    }

    const statusChanged = nextStatus !== current.status;
    const trackingChanged = nextTrackingCode !== current.postalTrackingCode;

    if (statusChanged || trackingChanged || liveStatusNote) {
      const nextMeta = ORDER_STATUS_META[nextStatus] || ORDER_STATUS_META.processing;
      let eventTitle = nextMeta.label;
      let eventNote = liveStatusNote;

      if (!eventNote) {
        if (statusChanged && trackingChanged && nextTrackingCode) {
          eventNote = `${nextMeta.liveText} — کد رهگیری ${nextTrackingCode} ثبت شد.`;
        } else if (statusChanged) {
          eventNote = nextMeta.liveText;
        } else if (trackingChanged && nextTrackingCode) {
          eventTitle = "ثبت یا ویرایش کد رهگیری";
          eventNote = `کد رهگیری مرسوله به ${nextTrackingCode} بروزرسانی شد.`;
        }
      } else if (!statusChanged) {
        eventTitle = nextMeta.shortLabel || nextMeta.label;
      }

      nextHistory.push({
        id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        status: nextStatus,
        stepKey: nextStatus === "pending_payment" ? "created" : nextStatus,
        title: eventTitle,
        note: eventNote,
        actor: actorName,
        at: nowIso,
      });
    }

    const updatedOrder = {
      ...current,
      status: nextStatus,
      paymentStatus: nextPaymentStatus,
      ...(nextPaidAt ? { paidAt: nextPaidAt } : {}),
      postalTrackingCode: nextTrackingCode,
      adminNote:
        body.adminNote !== undefined
          ? (body.adminNote || "").toString().trim()
          : current.adminNote || "",
      stockRestored,
      statusHistory: nextHistory,
      updatedAt: nowIso,
    };

    orders[idx] = updatedOrder;
    setCollection("orders", orders);

    appendAuditLog(admin, {
      action: "update",
      entity: "order",
      entityId: orderId,
      summary: `تغییر وضعیت سفارش ${orderId} به «${ORDER_STATUS_META[updatedOrder.status]?.label || updatedOrder.status}»${stockRestored && !current.stockRestored ? " + بازگشت موجودی به انبار" : ""}`,
      details: {
        status: updatedOrder.status,
        postalTrackingCode: updatedOrder.postalTrackingCode,
      },
    });

    return updatedOrder;
  },

  createCar(token, body = {}) {
    requireAdminPermission(token, "catalog:manage");

    const families = getCollection("carFamilies") || [];
    const cars = getCollection("cars") || [];

    const familyId = (body.familyId || "").toString().trim();
    const famIdx = families.findIndex((f) => f.id === familyId);
    if (famIdx === -1) {
      throw new ApiError({
        status: 404,
        code: "FAMILY_NOT_FOUND",
        message: "خانواده خودروی انتخاب‌شده یافت نشد",
      });
    }

    const name = (body.name || "").toString().trim();
    const slug = normalizeSlug(body.slug || name, "car");
    const engine = (body.engine || "").toString().trim();
    const years = (body.years || "").toString().trim();

    if (name.length < 2) {
      throw new ApiError({
        status: 400,
        code: "INVALID_CAR_NAME",
        message: "نام مدل خودرو الزامی است",
      });
    }

    if (cars.some((c) => c.slug.toLowerCase() === slug.toLowerCase())) {
      throw new ApiError({
        status: 409,
        code: "DUPLICATE_SLUG",
        message: "این اسلاگ خودرو قبلاً ثبت شده است",
      });
    }

    const family = families[famIdx];
    const newModel = {
      id: `car_${Date.now()}`,
      name,
      slug,
      engine: engine || "استاندارد کارخانه",
      years: years || "همه سال‌ها",
    };

    families[famIdx] = {
      ...family,
      models: [...family.models, newModel],
    };

    const flatCar = {
      ...newModel,
      familyId: family.id,
      familyName: family.name,
      manufacturerId: family.manufacturerId,
    };

    setCollection("carFamilies", families);
    setCollection("cars", [...cars, flatCar]);

    return flatCar;
  },

  updateCar(token, carId, body = {}) {
    requireAdminPermission(token, "catalog:manage");

    const families = getCollection("carFamilies") || [];
    const cars = getCollection("cars") || [];

    const carIdx = cars.findIndex((c) => c.id === carId);
    if (carIdx === -1) {
      throw new ApiError({
        status: 404,
        code: "CAR_NOT_FOUND",
        message: "مدل خودرو یافت نشد",
      });
    }

    const currentCar = cars[carIdx];
    const nextFamilyId = (body.familyId || currentCar.familyId).toString().trim();
    const targetFam = families.find((f) => f.id === nextFamilyId);
    if (!targetFam) {
      throw new ApiError({
        status: 404,
        code: "FAMILY_NOT_FOUND",
        message: "خانواده خودروی مقصد یافت نشد",
      });
    }

    const nextName =
      body.name !== undefined ? body.name.toString().trim() : currentCar.name;
    const nextSlug =
      body.slug !== undefined ? normalizeSlug(body.slug, "car") : currentCar.slug;
    const nextEngine =
      body.engine !== undefined ? body.engine.toString().trim() : currentCar.engine;
    const nextYears =
      body.years !== undefined ? body.years.toString().trim() : currentCar.years;

    if (
      cars.some(
        (c) => c.id !== carId && c.slug.toLowerCase() === nextSlug.toLowerCase()
      )
    ) {
      throw new ApiError({
        status: 409,
        code: "DUPLICATE_SLUG",
        message: "این اسلاگ برای خودروی دیگری ثبت شده است",
      });
    }

    const updatedModel = {
      id: carId,
      name: nextName,
      slug: nextSlug,
      engine: nextEngine,
      years: nextYears,
    };

    const nextFamilies = families.map((fam) => {
      const withoutCar = fam.models.filter((m) => m.id !== carId);
      if (fam.id === nextFamilyId) {
        return { ...fam, models: [...withoutCar, updatedModel] };
      }
      return { ...fam, models: withoutCar };
    });

    const updatedFlatCar = {
      ...updatedModel,
      familyId: targetFam.id,
      familyName: targetFam.name,
      manufacturerId: targetFam.manufacturerId,
    };

    const nextCars = cars.map((c) => (c.id === carId ? updatedFlatCar : c));

    setCollection("carFamilies", nextFamilies);
    setCollection("cars", nextCars);

    return updatedFlatCar;
  },

  deleteCar(token, carId) {
    requireAdminPermission(token, "catalog:manage");

    const products = getCollection("products") || [];
    const inUseCount = products.filter(
      (p) => Array.isArray(p.compatibleCarIds) && p.compatibleCarIds.includes(carId)
    ).length;

    if (inUseCount > 0) {
      throw new ApiError({
        status: 409,
        code: "IN_USE",
        message: `این خودرو به ${inUseCount} قطعه متصل است و قابل حذف نیست`,
      });
    }

    const families = getCollection("carFamilies") || [];
    const cars = getCollection("cars") || [];

    if (!cars.some((c) => c.id === carId)) {
      throw new ApiError({
        status: 404,
        code: "CAR_NOT_FOUND",
        message: "خودروی مورد نظر یافت نشد",
      });
    }

    setCollection(
      "carFamilies",
      families.map((fam) => ({
        ...fam,
        models: fam.models.filter((m) => m.id !== carId),
      }))
    );
    setCollection(
      "cars",
      cars.filter((c) => c.id !== carId)
    );

    return { deletedId: carId };
  },

  createCategory(token, body = {}) {
    requireAdminPermission(token, "catalog:manage");

    const categories = getCollection("categories") || [];
    const name = (body.name || "").toString().trim();
    const slug = normalizeSlug(body.slug || name, "cat");
    const description = (body.description || "").toString().trim();
    const iconName = (body.iconName || "Package").toString().trim();

    if (name.length < 2) {
      throw new ApiError({
        status: 400,
        code: "INVALID_CATEGORY_NAME",
        message: "نام دسته‌بندی الزامی است",
      });
    }

    if (categories.some((c) => c.slug.toLowerCase() === slug.toLowerCase())) {
      throw new ApiError({
        status: 409,
        code: "DUPLICATE_SLUG",
        message: "این اسلاگ دسته‌بندی قبلاً ثبت شده است",
      });
    }

    const newCat = {
      id: `cat_${Date.now()}`,
      name,
      slug,
      iconName,
      description,
    };

    setCollection("categories", [...categories, newCat]);
    return newCat;
  },

  updateCategory(token, categoryId, body = {}) {
    requireAdminPermission(token, "catalog:manage");

    const categories = getCollection("categories") || [];
    const idx = categories.findIndex((c) => c.id === categoryId);
    if (idx === -1) {
      throw new ApiError({
        status: 404,
        code: "CATEGORY_NOT_FOUND",
        message: "دسته‌بندی یافت نشد",
      });
    }

    const current = categories[idx];
    const nextSlug =
      body.slug !== undefined ? normalizeSlug(body.slug, "cat") : current.slug;

    if (
      categories.some(
        (c) => c.id !== categoryId && c.slug.toLowerCase() === nextSlug.toLowerCase()
      )
    ) {
      throw new ApiError({
        status: 409,
        code: "DUPLICATE_SLUG",
        message: "این اسلاگ قبلاً برای دسته‌بندی دیگری ثبت شده است",
      });
    }

    const updated = {
      ...current,
      name: body.name !== undefined ? body.name.toString().trim() : current.name,
      slug: nextSlug,
      iconName:
        body.iconName !== undefined ? body.iconName.toString().trim() : current.iconName,
      description:
        body.description !== undefined
          ? body.description.toString().trim()
          : current.description,
    };

    categories[idx] = updated;
    setCollection("categories", categories);
    return updated;
  },

  deleteCategory(token, categoryId) {
    requireAdminPermission(token, "catalog:manage");

    const products = getCollection("products") || [];
    const inUseCount = products.filter((p) => p.categoryId === categoryId).length;
    if (inUseCount > 0) {
      throw new ApiError({
        status: 409,
        code: "IN_USE",
        message: `این دسته‌بندی دارای ${inUseCount} محصول است و قابل حذف نیست`,
      });
    }

    const categories = getCollection("categories") || [];
    if (!categories.some((c) => c.id === categoryId)) {
      throw new ApiError({
        status: 404,
        code: "CATEGORY_NOT_FOUND",
        message: "دسته‌بندی مورد نظر یافت نشد",
      });
    }

    setCollection(
      "categories",
      categories.filter((c) => c.id !== categoryId)
    );
    return { deletedId: categoryId };
  },

  createBrand(token, body = {}) {
    requireAdminPermission(token, "catalog:manage");

    const brands = getCollection("brands") || [];
    const name = (body.name || "").toString().trim();
    const slug = normalizeSlug(body.slug || name, "brand");
    const country = (body.country || "ایران").toString().trim();
    const isOriginalCompany = Boolean(body.isOriginalCompany);

    if (name.length < 2) {
      throw new ApiError({
        status: 400,
        code: "INVALID_BRAND_NAME",
        message: "نام برند الزامی است",
      });
    }

    if (brands.some((b) => b.slug.toLowerCase() === slug.toLowerCase())) {
      throw new ApiError({
        status: 409,
        code: "DUPLICATE_SLUG",
        message: "این اسلاگ برند قبلاً ثبت شده است",
      });
    }

    const newBrand = {
      id: `brand_${Date.now()}`,
      name,
      slug,
      country,
      isOriginalCompany,
    };

    setCollection("brands", [...brands, newBrand]);
    return newBrand;
  },

  updateBrand(token, brandId, body = {}) {
    requireAdminPermission(token, "catalog:manage");

    const brands = getCollection("brands") || [];
    const idx = brands.findIndex((b) => b.id === brandId);
    if (idx === -1) {
      throw new ApiError({
        status: 404,
        code: "BRAND_NOT_FOUND",
        message: "برند مورد نظر یافت نشد",
      });
    }

    const current = brands[idx];
    const nextSlug =
      body.slug !== undefined ? normalizeSlug(body.slug, "brand") : current.slug;

    if (
      brands.some(
        (b) => b.id !== brandId && b.slug.toLowerCase() === nextSlug.toLowerCase()
      )
    ) {
      throw new ApiError({
        status: 409,
        code: "DUPLICATE_SLUG",
        message: "این اسلاگ قبلاً برای برند دیگری ثبت شده است",
      });
    }

    const updated = {
      ...current,
      name: body.name !== undefined ? body.name.toString().trim() : current.name,
      slug: nextSlug,
      country:
        body.country !== undefined ? body.country.toString().trim() : current.country,
      isOriginalCompany:
        body.isOriginalCompany !== undefined
          ? Boolean(body.isOriginalCompany)
          : current.isOriginalCompany,
    };

    brands[idx] = updated;
    setCollection("brands", brands);
    return updated;
  },

  deleteBrand(token, brandId) {
    requireAdminPermission(token, "catalog:manage");

    const products = getCollection("products") || [];
    const inUseCount = products.filter((p) => p.brandId === brandId).length;
    if (inUseCount > 0) {
      throw new ApiError({
        status: 409,
        code: "IN_USE",
        message: `این برند دارای ${inUseCount} محصول در کاتالوگ است و قابل حذف نیست`,
      });
    }

    const brands = getCollection("brands") || [];
    if (!brands.some((b) => b.id === brandId)) {
      throw new ApiError({
        status: 404,
        code: "BRAND_NOT_FOUND",
        message: "برند مورد نظر یافت نشد",
      });
    }

    setCollection(
      "brands",
      brands.filter((b) => b.id !== brandId)
    );
    return { deletedId: brandId };
  },

  getCustomers(token, params = {}) {
    requireAdminPermission(token, "customers:view");

    const users = getCollection("users") || [];
    const orders = getCollection("orders") || [];

    let list = users.map((u) => {
      const { password: _password, ...safeUser } = u;
      const userOrders = orders
        .filter((o) => o.userId === u.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      const totalSpent = userOrders
        .filter((o) => o.paymentStatus === "paid" && o.status !== "cancelled")
        .reduce((sum, o) => sum + (Number(o.payableAmount) || 0), 0);

      return {
        ...safeUser,
        orderCount: userOrders.length,
        totalSpent,
        lastOrderAt: userOrders[0]?.createdAt || null,
        orders: userOrders,
      };
    });

    const roleFilter = (params.role || "all").toString();
    if (roleFilter && roleFilter !== "all") {
      list = list.filter((u) => u.role === roleFilter);
    }

    const q = toEnglishDigits(params.q || "").trim().toLowerCase();
    if (q) {
      list = list.filter(
        (u) =>
          (u.fullName || "").toLowerCase().includes(q) ||
          (u.username || "").toLowerCase().includes(q) ||
          toEnglishDigits(u.phone || "").includes(q)
      );
    }

    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return {
      items: list,
      total: list.length,
    };
  },

  getAdmins(token, params = {}) {
    requireAdminPermission(token, "admins:manage");

    const users = getCollection("users") || [];
    const allAdmins = users
      .filter((u) => u.role === "admin")
      .map((u) => {
        const { password: _password, ...safeUser } = u;
        const adminRole = u.adminRole || "super_admin";
        return {
          ...safeUser,
          adminRole,
          permissions: getUserPermissions({ ...safeUser, adminRole }),
          isActive: u.isActive !== false,
        };
      });

    const summary = {
      total: allAdmins.length,
      active: allAdmins.filter((a) => a.isActive).length,
      superAdmins: allAdmins.filter((a) => a.adminRole === "super_admin" && a.isActive)
        .length,
    };

    let list = [...allAdmins];

    const roleFilter = (params.adminRole || "all").toString();
    if (roleFilter && roleFilter !== "all") {
      list = list.filter((a) => a.adminRole === roleFilter);
    }

    const q = toEnglishDigits(params.q || "").trim().toLowerCase();
    if (q) {
      list = list.filter(
        (a) =>
          (a.fullName || "").toLowerCase().includes(q) ||
          (a.username || "").toLowerCase().includes(q) ||
          toEnglishDigits(a.phone || "").includes(q)
      );
    }

    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return {
      items: list,
      total: list.length,
      summary,
    };
  },

  createAdmin(token, body = {}) {
    requireAdminPermission(token, "admins:manage");

    const fullName = (body.fullName || "").toString().trim();
    const username = (body.username || "").toString().trim();
    const phone = toEnglishDigits(body.phone || "").trim();
    const password = (body.password || "").toString();
    const adminRole = (body.adminRole || "custom").toString();
    const isActive = body.isActive !== false;

    if (fullName.length < 2) {
      throw new ApiError({
        status: 400,
        code: "INVALID_NAME",
        message: "نام و نام خانوادگی مدیر باید حداقل ۲ کاراکتر باشد",
      });
    }

    if (username.length < 3) {
      throw new ApiError({
        status: 400,
        code: "INVALID_USERNAME",
        message: "نام کاربری باید حداقل ۳ کاراکتر باشد",
      });
    }

    if (!/^09\d{9}$/.test(phone)) {
      throw new ApiError({
        status: 400,
        code: "INVALID_PHONE",
        message: "شماره موبایل واردشده معتبر نیست",
      });
    }

    if (password.length < 6) {
      throw new ApiError({
        status: 400,
        code: "WEAK_PASSWORD",
        message: "رمز عبور باید حداقل ۶ کاراکتر باشد",
      });
    }

    if (!Object.prototype.hasOwnProperty.call(ADMIN_ROLE_PRESETS, adminRole)) {
      throw new ApiError({
        status: 400,
        code: "INVALID_ADMIN_ROLE",
        message: "نقش مدیریتی انتخاب‌شده معتبر نیست",
      });
    }

    const permissions =
      adminRole === "super_admin"
        ? [...ALL_ADMIN_PERMISSION_KEYS]
        : Array.from(
            new Set(
              (Array.isArray(body.permissions) ? body.permissions : []).filter((p) =>
                ALL_ADMIN_PERMISSION_KEYS.includes(p)
              )
            )
          );

    if (permissions.length === 0) {
      throw new ApiError({
        status: 400,
        code: "MISSING_PERMISSIONS",
        message: "حداقل یک سطح دسترسی برای مدیر انتخاب کنید",
      });
    }

    const users = getCollection("users") || [];
    const duplicate = users.find(
      (u) =>
        u.phone === phone ||
        (u.username && u.username.toLowerCase() === username.toLowerCase())
    );

    if (duplicate) {
      throw new ApiError({
        status: 409,
        code: "USER_EXISTS",
        message: "کاربری با این نام کاربری یا شماره موبایل قبلاً ثبت شده است",
      });
    }

    const newAdmin = {
      id: `user_admin_${Date.now()}`,
      username,
      password,
      fullName,
      phone,
      phoneVerified: true,
      role: "admin",
      adminRole,
      permissions,
      isActive,
      province: "تهران",
      city: "تهران",
      address: "",
      postalCode: "",
      addresses: [],
      createdAt: new Date().toISOString(),
    };

    users.unshift(newAdmin);
    setCollection("users", users);

    appendAuditLog(requireAdminPermission(token, "admins:manage"), {
      action: "create",
      entity: "admin",
      entityId: newAdmin.id,
      summary: `تعریف حساب مدیر جدید: ${newAdmin.fullName} (@${newAdmin.username})`,
      details: { adminRole: newAdmin.adminRole },
    });

    const { password: _password, ...safeAdmin } = newAdmin;
    return safeAdmin;
  },

  updateAdmin(token, adminId, body = {}) {
    const currentUser = requireAdminPermission(token, "admins:manage");

    const users = getCollection("users") || [];
    const idx = users.findIndex((u) => u.id === adminId && u.role === "admin");
    if (idx === -1) {
      throw new ApiError({
        status: 404,
        code: "ADMIN_NOT_FOUND",
        message: "حساب مدیر مورد نظر یافت نشد",
      });
    }

    const target = users[idx];
    const nextFullName =
      body.fullName !== undefined ? body.fullName.toString().trim() : target.fullName;
    const nextUsername =
      body.username !== undefined ? body.username.toString().trim() : target.username;
    const nextPhone =
      body.phone !== undefined
        ? toEnglishDigits(body.phone).trim()
        : target.phone;
    const nextAdminRole =
      body.adminRole !== undefined
        ? body.adminRole.toString()
        : target.adminRole || "super_admin";
    const nextIsActive =
      body.isActive !== undefined ? Boolean(body.isActive) : target.isActive !== false;

    if (nextFullName.length < 2) {
      throw new ApiError({
        status: 400,
        code: "INVALID_NAME",
        message: "نام و نام خانوادگی مدیر باید حداقل ۲ کاراکتر باشد",
      });
    }

    if (!nextUsername || nextUsername.length < 3) {
      throw new ApiError({
        status: 400,
        code: "INVALID_USERNAME",
        message: "نام کاربری باید حداقل ۳ کاراکتر باشد",
      });
    }

    if (!/^09\d{9}$/.test(nextPhone)) {
      throw new ApiError({
        status: 400,
        code: "INVALID_PHONE",
        message: "شماره موبایل واردشده معتبر نیست",
      });
    }

    if (!Object.prototype.hasOwnProperty.call(ADMIN_ROLE_PRESETS, nextAdminRole)) {
      throw new ApiError({
        status: 400,
        code: "INVALID_ADMIN_ROLE",
        message: "نقش مدیریتی انتخاب‌شده معتبر نیست",
      });
    }

    const duplicate = users.find(
      (u) =>
        u.id !== adminId &&
        (u.phone === nextPhone ||
          (u.username && u.username.toLowerCase() === nextUsername.toLowerCase()))
    );

    if (duplicate) {
      throw new ApiError({
        status: 409,
        code: "USER_EXISTS",
        message: "نام کاربری یا شماره موبایل قبلاً توسط کاربر دیگری استفاده شده است",
      });
    }

    let nextPassword = target.password;
    if (body.password !== undefined && body.password.toString().length > 0) {
      const candidatePwd = body.password.toString();
      if (candidatePwd.length < 6) {
        throw new ApiError({
          status: 400,
          code: "WEAK_PASSWORD",
          message: "رمز عبور جدید باید حداقل ۶ کاراکتر باشد",
        });
      }
      nextPassword = candidatePwd;
    }

    const nextPermissions =
      nextAdminRole === "super_admin"
        ? [...ALL_ADMIN_PERMISSION_KEYS]
        : body.permissions !== undefined
        ? Array.from(
            new Set(
              (Array.isArray(body.permissions) ? body.permissions : []).filter((p) =>
                ALL_ADMIN_PERMISSION_KEYS.includes(p)
              )
            )
          )
        : getUserPermissions({ ...target, adminRole: nextAdminRole });

    if (nextPermissions.length === 0) {
      throw new ApiError({
        status: 400,
        code: "MISSING_PERMISSIONS",
        message: "حداقل یک سطح دسترسی برای مدیر انتخاب کنید",
      });
    }

    // Safety checks against self-lockout and losing the last active super admin
    if (adminId === currentUser.id) {
      if (!nextIsActive) {
        throw new ApiError({
          status: 400,
          code: "CANNOT_DISABLE_SELF",
          message: "نمی‌توانید حساب کاربری فعال خودتان را غیرفعال کنید",
        });
      }
      if (!nextPermissions.includes("admins:manage")) {
        throw new ApiError({
          status: 400,
          code: "CANNOT_REVOKE_OWN_ADMIN_ACCESS",
          message: "نمی‌توانید دسترسی مدیریت مدیران را از حساب خودتان حذف کنید",
        });
      }
    }

    const wasSuperActive =
      (target.adminRole || "super_admin") === "super_admin" && target.isActive !== false;
    const willBeSuperActive = nextAdminRole === "super_admin" && nextIsActive;

    if (wasSuperActive && !willBeSuperActive) {
      const otherActiveSuperAdmins = users.filter(
        (u) =>
          u.id !== adminId &&
          u.role === "admin" &&
          (u.adminRole || "super_admin") === "super_admin" &&
          u.isActive !== false
      );
      if (otherActiveSuperAdmins.length === 0) {
        throw new ApiError({
          status: 409,
          code: "LAST_SUPER_ADMIN",
          message: "حداقل یک مدیر ارشد فعال باید در سیستم باقی بماند",
        });
      }
    }

    const updated = {
      ...target,
      fullName: nextFullName,
      username: nextUsername,
      phone: nextPhone,
      password: nextPassword,
      adminRole: nextAdminRole,
      permissions: nextPermissions,
      isActive: nextIsActive,
      updatedAt: new Date().toISOString(),
    };

    users[idx] = updated;
    setCollection("users", users);

    appendAuditLog(currentUser, {
      action: "update",
      entity: "admin",
      entityId: adminId,
      summary: `ویرایش نقش و سطوح دسترسی مدیر: ${updated.fullName}`,
      details: { adminRole: updated.adminRole, isActive: updated.isActive },
    });

    const { password: _password, ...safeAdmin } = updated;
    return safeAdmin;
  },

  deleteAdmin(token, adminId) {
    const currentUser = requireAdminPermission(token, "admins:manage");

    if (adminId === currentUser.id) {
      throw new ApiError({
        status: 400,
        code: "CANNOT_DELETE_SELF",
        message: "امکان حذف حساب کاربری که هم‌اکنون با آن وارد شده‌اید وجود ندارد",
      });
    }

    const users = getCollection("users") || [];
    const target = users.find((u) => u.id === adminId && u.role === "admin");
    if (!target) {
      throw new ApiError({
        status: 404,
        code: "ADMIN_NOT_FOUND",
        message: "حساب مدیر مورد نظر یافت نشد",
      });
    }

    const isSuperActive =
      (target.adminRole || "super_admin") === "super_admin" && target.isActive !== false;
    if (isSuperActive) {
      const otherActiveSuperAdmins = users.filter(
        (u) =>
          u.id !== adminId &&
          u.role === "admin" &&
          (u.adminRole || "super_admin") === "super_admin" &&
          u.isActive !== false
      );
      if (otherActiveSuperAdmins.length === 0) {
        throw new ApiError({
          status: 409,
          code: "LAST_SUPER_ADMIN",
          message: "آخرین مدیر ارشد فعال سیستم قابل حذف نیست",
        });
      }
    }

    setCollection(
      "users",
      users.filter((u) => u.id !== adminId)
    );

    appendAuditLog(currentUser, {
      action: "delete",
      entity: "admin",
      entityId: adminId,
      summary: `حذف حساب مدیریتی: ${target.fullName || target.username}`,
    });

    return { deletedId: adminId };
  },
};
