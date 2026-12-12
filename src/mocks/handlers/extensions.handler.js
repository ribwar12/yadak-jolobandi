import { ApiError } from "@/lib/api-error";
import { toEnglishDigits } from "@/lib/utils";
import { getCollection, setCollection } from "../storage";
import { appendAuditLog } from "./audit.helper";
import {
  requireAdminPermission,
  requireAnyAdminPermission,
  requireAuth,
} from "./auth.handler";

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

function parseOptionalInt(value) {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(toEnglishDigits(value));
  if (!Number.isFinite(num)) return NaN;
  return Math.round(num);
}

export const extensionsHandlers = {
  // ============================================================================
  // 1. Customer Reviews
  // ============================================================================
  getProductReviews(slugOrId) {
    const products = getCollection("products") || [];
    const product = products.find(
      (p) => p.slug === slugOrId || p.id === slugOrId
    );
    if (!product) {
      throw new ApiError({
        status: 404,
        code: "PRODUCT_NOT_FOUND",
        message: "محصول یافت نشد",
      });
    }

    const reviews = (getCollection("reviews") || [])
      .filter((r) => r.productId === product.id && r.status === "approved")
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const totalCount = reviews.length;
    const averageRating =
      totalCount > 0
        ? Number(
            (
              reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) /
              totalCount
            ).toFixed(1)
          )
        : 0;

    return {
      items: reviews,
      totalCount,
      averageRating,
    };
  },

  createProductReview(token, slugOrId, body = {}) {
    const user = requireAuth(token);
    const products = getCollection("products") || [];
    const product = products.find(
      (p) => (p.slug === slugOrId || p.id === slugOrId) && p.isActive !== false
    );
    if (!product) {
      throw new ApiError({
        status: 404,
        code: "PRODUCT_NOT_FOUND",
        message: "محصول یافت نشد",
      });
    }

    const rating = Number(body.rating);
    const comment = (body.comment || "").toString().trim();
    const carName = (body.carName || "").toString().trim();

    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      throw new ApiError({
        status: 400,
        code: "INVALID_RATING",
        message: "امتیاز باید بین ۱ تا ۵ ستاره باشد",
      });
    }

    if (comment.length < 5) {
      throw new ApiError({
        status: 400,
        code: "INVALID_COMMENT",
        message: "متن نظر باید حداقل ۵ کاراکتر باشد",
      });
    }

    const orders = getCollection("orders") || [];
    const isVerifiedBuyer = orders.some(
      (o) =>
        o.userId === user.id &&
        o.paymentStatus === "paid" &&
        (o.items || []).some((item) => item.productId === product.id)
    );

    const newReview = {
      id: `rev_${Date.now()}`,
      productId: product.id,
      productTitle: product.title,
      productSlug: product.slug,
      userId: user.id,
      authorName:
        (body.authorName || user.fullName || user.username || "خریدار").toString().trim(),
      carName,
      rating: Math.round(rating),
      comment,
      status: "pending",
      isVerifiedBuyer,
      adminReply: "",
      createdAt: new Date().toISOString(),
    };

    const reviews = getCollection("reviews") || [];
    setCollection("reviews", [newReview, ...reviews]);

    return newReview;
  },

  getAdminReviews(token, params = {}) {
    requireAdminPermission(token, "reviews:manage");
    const all = [...(getCollection("reviews") || [])].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    const counts = {
      all: all.length,
      pending: all.filter((r) => r.status === "pending").length,
      approved: all.filter((r) => r.status === "approved").length,
      rejected: all.filter((r) => r.status === "rejected").length,
    };

    let list = [...all];
    const status = (params.status || "all").toString();
    if (status && status !== "all") {
      list = list.filter((r) => r.status === status);
    }

    const q = (params.q || "").toString().trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          (r.authorName || "").toLowerCase().includes(q) ||
          (r.productTitle || "").toLowerCase().includes(q) ||
          (r.comment || "").toLowerCase().includes(q)
      );
    }

    return { items: list, counts, total: list.length };
  },

  updateAdminReview(token, reviewId, body = {}) {
    const admin = requireAdminPermission(token, "reviews:manage");
    const reviews = getCollection("reviews") || [];
    const idx = reviews.findIndex((r) => r.id === reviewId);
    if (idx === -1) {
      throw new ApiError({
        status: 404,
        code: "REVIEW_NOT_FOUND",
        message: "نظر مورد نظر یافت نشد",
      });
    }

    const current = reviews[idx];
    const nextStatus =
      body.status !== undefined && ["pending", "approved", "rejected"].includes(body.status)
        ? body.status
        : current.status;

    const updated = {
      ...current,
      status: nextStatus,
      adminReply:
        body.adminReply !== undefined
          ? (body.adminReply || "").toString().trim()
          : current.adminReply || "",
      updatedAt: new Date().toISOString(),
    };

    reviews[idx] = updated;
    setCollection("reviews", reviews);

    appendAuditLog(admin, {
      action: "update",
      entity: "review",
      entityId: reviewId,
      summary: `تغییر وضعیت نظر «${updated.authorName}» به ${updated.status}`,
      details: { productId: updated.productId, status: updated.status },
    });

    return updated;
  },

  deleteAdminReview(token, reviewId) {
    const admin = requireAdminPermission(token, "reviews:manage");
    const reviews = getCollection("reviews") || [];
    const target = reviews.find((r) => r.id === reviewId);
    if (!target) {
      throw new ApiError({
        status: 404,
        code: "REVIEW_NOT_FOUND",
        message: "نظر مورد نظر یافت نشد",
      });
    }

    setCollection(
      "reviews",
      reviews.filter((r) => r.id !== reviewId)
    );

    appendAuditLog(admin, {
      action: "delete",
      entity: "review",
      entityId: reviewId,
      summary: `حذف نظر «${target.authorName}» روی ${target.productTitle}`,
    });

    return { deletedId: reviewId };
  },

  // ============================================================================
  // 3. Homepage Banners / Slider
  // ============================================================================
  getPublicBanners() {
    return (getCollection("banners") || [])
      .filter((b) => b.isActive !== false)
      .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
  },

  getAdminBanners(token) {
    requireAdminPermission(token, "banners:manage");
    const items = [...(getCollection("banners") || [])].sort(
      (a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0)
    );
    return { items, total: items.length };
  },

  createBanner(token, body = {}) {
    const admin = requireAdminPermission(token, "banners:manage");
    const banners = getCollection("banners") || [];

    const title = (body.title || "").toString().trim();
    if (title.length < 2) {
      throw new ApiError({
        status: 400,
        code: "INVALID_TITLE",
        message: "عنوان بنر الزامی است",
      });
    }

    const maxOrder = banners.reduce(
      (max, b) => Math.max(max, Number(b.sortOrder) || 0),
      0
    );

    const newBanner = {
      id: `banner_${Date.now()}`,
      tag: (body.tag || "").toString().trim(),
      title,
      subtitle: (body.subtitle || "").toString().trim(),
      ctaLabel: (body.ctaLabel || "مشاهده محصولات").toString().trim(),
      href: (body.href || "/products").toString().trim(),
      image: (body.image || "/images/banners/hero-bundles.jpg").toString().trim(),
      imageAlt: (body.imageAlt || title).toString().trim(),
      sortOrder: parseOptionalInt(body.sortOrder) ?? maxOrder + 1,
      isActive: body.isActive !== false,
      createdAt: new Date().toISOString(),
    };

    setCollection("banners", [...banners, newBanner]);

    appendAuditLog(admin, {
      action: "create",
      entity: "banner",
      entityId: newBanner.id,
      summary: `افزودن بنر جدید صفحه اصلی: ${newBanner.title}`,
    });

    return newBanner;
  },

  updateBanner(token, bannerId, body = {}) {
    const admin = requireAdminPermission(token, "banners:manage");
    const banners = getCollection("banners") || [];
    const idx = banners.findIndex((b) => b.id === bannerId);
    if (idx === -1) {
      throw new ApiError({
        status: 404,
        code: "BANNER_NOT_FOUND",
        message: "بنر مورد نظر یافت نشد",
      });
    }

    const current = banners[idx];
    const updated = {
      ...current,
      tag: body.tag !== undefined ? body.tag.toString().trim() : current.tag,
      title: body.title !== undefined ? body.title.toString().trim() : current.title,
      subtitle:
        body.subtitle !== undefined ? body.subtitle.toString().trim() : current.subtitle,
      ctaLabel:
        body.ctaLabel !== undefined ? body.ctaLabel.toString().trim() : current.ctaLabel,
      href: body.href !== undefined ? body.href.toString().trim() : current.href,
      image: body.image !== undefined ? body.image.toString().trim() : current.image,
      imageAlt:
        body.imageAlt !== undefined ? body.imageAlt.toString().trim() : current.imageAlt,
      sortOrder:
        body.sortOrder !== undefined
          ? parseOptionalInt(body.sortOrder) ?? current.sortOrder
          : current.sortOrder,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : current.isActive,
      updatedAt: new Date().toISOString(),
    };

    banners[idx] = updated;
    setCollection("banners", banners);

    appendAuditLog(admin, {
      action: "update",
      entity: "banner",
      entityId: bannerId,
      summary: `ویرایش بنر صفحه اصلی: ${updated.title}`,
    });

    return updated;
  },

  deleteBanner(token, bannerId) {
    const admin = requireAdminPermission(token, "banners:manage");
    const banners = getCollection("banners") || [];
    const target = banners.find((b) => b.id === bannerId);
    if (!target) {
      throw new ApiError({
        status: 404,
        code: "BANNER_NOT_FOUND",
        message: "بنر مورد نظر یافت نشد",
      });
    }

    setCollection(
      "banners",
      banners.filter((b) => b.id !== bannerId)
    );

    appendAuditLog(admin, {
      action: "delete",
      entity: "banner",
      entityId: bannerId,
      summary: `حذف بنر: ${target.title}`,
    });

    return { deletedId: bannerId };
  },

  // ============================================================================
  // 4. Technical Blog & Articles
  // ============================================================================
  getPublicPosts(params = {}) {
    let list = (getCollection("posts") || [])
      .filter((p) => p.status === "published")
      .sort(
        (a, b) =>
          new Date(b.publishedAt || b.createdAt) -
          new Date(a.publishedAt || a.createdAt)
      );

    const category = (params.category || "all").toString();
    if (category && category !== "all") {
      list = list.filter((p) => p.category === category);
    }

    const q = (params.q || "").toString().trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          (p.title || "").toLowerCase().includes(q) ||
          (p.excerpt || "").toLowerCase().includes(q) ||
          (p.category || "").toLowerCase().includes(q)
      );
    }

    const categories = Array.from(
      new Set(
        (getCollection("posts") || [])
          .filter((p) => p.status === "published" && p.category)
          .map((p) => p.category)
      )
    );

    return { items: list, categories, total: list.length };
  },

  getPublicPostBySlug(slugOrId) {
    const posts = getCollection("posts") || [];
    const post = posts.find(
      (p) =>
        (p.slug === slugOrId || p.id === slugOrId) && p.status === "published"
    );

    if (!post) {
      throw new ApiError({
        status: 404,
        code: "POST_NOT_FOUND",
        message: "مقاله مورد نظر یافت نشد",
      });
    }

    const relatedPosts = posts
      .filter((p) => p.id !== post.id && p.status === "published")
      .slice(0, 3);

    return { post, relatedPosts };
  },

  getAdminPosts(token, params = {}) {
    requireAdminPermission(token, "blog:manage");
    const all = [...(getCollection("posts") || [])].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    const counts = {
      all: all.length,
      published: all.filter((p) => p.status === "published").length,
      draft: all.filter((p) => p.status === "draft").length,
    };

    let list = [...all];
    const status = (params.status || "all").toString();
    if (status && status !== "all") {
      list = list.filter((p) => p.status === status);
    }

    const q = (params.q || "").toString().trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          (p.title || "").toLowerCase().includes(q) ||
          (p.category || "").toLowerCase().includes(q)
      );
    }

    return { items: list, counts, total: list.length };
  },

  createPost(token, body = {}) {
    const admin = requireAdminPermission(token, "blog:manage");
    const posts = getCollection("posts") || [];

    const title = (body.title || "").toString().trim();
    const slug = normalizeSlug(body.slug || title, "article");
    const content = (body.content || "").toString().trim();

    if (title.length < 3) {
      throw new ApiError({
        status: 400,
        code: "INVALID_TITLE",
        message: "عنوان مقاله الزامی است",
      });
    }

    if (posts.some((p) => p.slug.toLowerCase() === slug.toLowerCase())) {
      throw new ApiError({
        status: 409,
        code: "DUPLICATE_SLUG",
        message: "این نشانی (Slug) قبلاً برای مقاله دیگری ثبت شده است",
      });
    }

    if (content.length < 20) {
      throw new ApiError({
        status: 400,
        code: "INVALID_CONTENT",
        message: "متن مقاله باید حداقل ۲۰ کاراکتر باشد",
      });
    }

    const status = body.status === "draft" ? "draft" : "published";
    const now = new Date().toISOString();

    const newPost = {
      id: `post_${Date.now()}`,
      title,
      slug,
      category: (body.category || "آموزش نصب و گشتاور").toString().trim(),
      excerpt: (body.excerpt || content.slice(0, 140)).toString().trim(),
      content,
      coverImage: (body.coverImage || "/images/banners/hero-workshop.jpg").toString().trim(),
      authorName: (body.authorName || admin.fullName || "تیم فنی یدک‌جلوبندی")
        .toString()
        .trim(),
      readingMinutes: Math.max(1, parseOptionalInt(body.readingMinutes) ?? 4),
      metaTitle: (body.metaTitle || title).toString().trim(),
      metaDescription: (body.metaDescription || "").toString().trim(),
      status,
      publishedAt: status === "published" ? now : null,
      createdAt: now,
    };

    setCollection("posts", [newPost, ...posts]);

    appendAuditLog(admin, {
      action: "create",
      entity: "post",
      entityId: newPost.id,
      summary: `ایجاد مقاله فنی: ${newPost.title}`,
    });

    return newPost;
  },

  updatePost(token, postId, body = {}) {
    const admin = requireAdminPermission(token, "blog:manage");
    const posts = getCollection("posts") || [];
    const idx = posts.findIndex((p) => p.id === postId);
    if (idx === -1) {
      throw new ApiError({
        status: 404,
        code: "POST_NOT_FOUND",
        message: "مقاله مورد نظر یافت نشد",
      });
    }

    const current = posts[idx];
    const nextSlug =
      body.slug !== undefined ? normalizeSlug(body.slug, "article") : current.slug;

    if (
      posts.some(
        (p) => p.id !== postId && p.slug.toLowerCase() === nextSlug.toLowerCase()
      )
    ) {
      throw new ApiError({
        status: 409,
        code: "DUPLICATE_SLUG",
        message: "این نشانی (Slug) قبلاً ثبت شده است",
      });
    }

    const nextStatus =
      body.status !== undefined
        ? body.status === "draft"
          ? "draft"
          : "published"
        : current.status;

    const updated = {
      ...current,
      title: body.title !== undefined ? body.title.toString().trim() : current.title,
      slug: nextSlug,
      category:
        body.category !== undefined ? body.category.toString().trim() : current.category,
      excerpt:
        body.excerpt !== undefined ? body.excerpt.toString().trim() : current.excerpt,
      content:
        body.content !== undefined ? body.content.toString().trim() : current.content,
      coverImage:
        body.coverImage !== undefined
          ? body.coverImage.toString().trim()
          : current.coverImage,
      authorName:
        body.authorName !== undefined
          ? body.authorName.toString().trim()
          : current.authorName,
      readingMinutes:
        body.readingMinutes !== undefined
          ? Math.max(1, parseOptionalInt(body.readingMinutes) ?? 4)
          : current.readingMinutes,
      metaTitle:
        body.metaTitle !== undefined ? body.metaTitle.toString().trim() : current.metaTitle,
      metaDescription:
        body.metaDescription !== undefined
          ? body.metaDescription.toString().trim()
          : current.metaDescription,
      status: nextStatus,
      publishedAt:
        nextStatus === "published"
          ? current.publishedAt || new Date().toISOString()
          : current.publishedAt,
      updatedAt: new Date().toISOString(),
    };

    posts[idx] = updated;
    setCollection("posts", posts);

    appendAuditLog(admin, {
      action: "update",
      entity: "post",
      entityId: postId,
      summary: `ویرایش مقاله: ${updated.title}`,
    });

    return updated;
  },

  deletePost(token, postId) {
    const admin = requireAdminPermission(token, "blog:manage");
    const posts = getCollection("posts") || [];
    const target = posts.find((p) => p.id === postId);
    if (!target) {
      throw new ApiError({
        status: 404,
        code: "POST_NOT_FOUND",
        message: "مقاله مورد نظر یافت نشد",
      });
    }

    setCollection(
      "posts",
      posts.filter((p) => p.id !== postId)
    );

    appendAuditLog(admin, {
      action: "delete",
      entity: "post",
      entityId: postId,
      summary: `حذف مقاله: ${target.title}`,
    });

    return { deletedId: postId };
  },

  // ============================================================================
  // 5. Sales & Financial Reports
  // ============================================================================
  getSalesReport(token, params = {}) {
    requireAdminPermission(token, "reports:view");
    const range = (params.range || "all").toString();

    const orders = getCollection("orders") || [];
    const products = getCollection("products") || [];
    const brands = getCollection("brands") || [];

    const now = Date.now();
    const rangeDaysMap = { "7d": 7, "30d": 30, "90d": 90 };
    const days = rangeDaysMap[range] || null;
    const cutoff = days ? now - days * 24 * 60 * 60 * 1000 : null;

    const filteredPaidOrders = orders
      .filter((o) => o.paymentStatus === "paid" && o.status !== "cancelled")
      .filter((o) => (!cutoff ? true : new Date(o.createdAt).getTime() >= cutoff))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const totalRevenue = filteredPaidOrders.reduce(
      (sum, o) => sum + (Number(o.payableAmount) || 0),
      0
    );
    const ordersCount = filteredPaidOrders.length;
    const avgOrderValue =
      ordersCount > 0 ? Math.round(totalRevenue / ordersCount) : 0;
    const totalDiscounts = filteredPaidOrders.reduce(
      (sum, o) => sum + (Number(o.discountTotal) || 0),
      0
    );

    // Group by date for timeline
    const timelineMap = new Map();
    for (const o of [...filteredPaidOrders].reverse()) {
      const dateKey = (o.createdAt || "").slice(0, 10) || "نامشخص";
      const prev = timelineMap.get(dateKey) || {
        date: dateKey,
        revenue: 0,
        ordersCount: 0,
      };
      prev.revenue += Number(o.payableAmount) || 0;
      prev.ordersCount += 1;
      timelineMap.set(dateKey, prev);
    }
    const timeline = Array.from(timelineMap.values());

    // Sales by province
    const provinceMap = new Map();
    for (const o of filteredPaidOrders) {
      const prov = o.customer?.province || "نامشخص";
      const prev = provinceMap.get(prov) || {
        province: prov,
        revenue: 0,
        ordersCount: 0,
      };
      prev.revenue += Number(o.payableAmount) || 0;
      prev.ordersCount += 1;
      provinceMap.set(prov, prev);
    }
    const salesByProvince = Array.from(provinceMap.values()).sort(
      (a, b) => b.revenue - a.revenue
    );

    // Top products from cumulative catalog salesCount & paid orders
    const topProducts = [...products]
      .map((p) => {
        const brand = brands.find((b) => b.id === p.brandId);
        const effPrice =
          p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
        return {
          id: p.id,
          title: p.title,
          sku: p.sku,
          brandName: brand?.name || "—",
          salesCount: Number(p.salesCount) || 0,
          estimatedRevenue: (Number(p.salesCount) || 0) * effPrice,
        };
      })
      .sort((a, b) => b.salesCount - a.salesCount)
      .slice(0, 8);

    // Brand breakdown
    const brandSalesMap = new Map();
    for (const p of products) {
      const brand = brands.find((b) => b.id === p.brandId);
      const bName = brand?.name || "سایر";
      const prev = brandSalesMap.get(bName) || { brandName: bName, salesCount: 0 };
      prev.salesCount += Number(p.salesCount) || 0;
      brandSalesMap.set(bName, prev);
    }
    const totalBrandUnits = Array.from(brandSalesMap.values()).reduce(
      (s, b) => s + b.salesCount,
      0
    );
    const topBrands = Array.from(brandSalesMap.values())
      .map((b) => ({
        ...b,
        sharePercent:
          totalBrandUnits > 0
            ? Math.round((b.salesCount / totalBrandUnits) * 100)
            : 0,
      }))
      .sort((a, b) => b.salesCount - a.salesCount);

    return {
      range,
      kpis: {
        totalRevenue,
        ordersCount,
        avgOrderValue,
        totalDiscounts,
      },
      timeline,
      salesByProvince,
      topProducts,
      topBrands,
      orders: filteredPaidOrders,
    };
  },

  // ============================================================================
  // 6. Audit Logs
  // ============================================================================
  getAuditLogs(token, params = {}) {
    requireAdminPermission(token, "audit:view");
    let list = [...(getCollection("auditLogs") || [])].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    const entity = (params.entity || "all").toString();
    if (entity && entity !== "all") {
      list = list.filter((l) => l.entity === entity);
    }

    const q = (params.q || "").toString().trim().toLowerCase();
    if (q) {
      list = list.filter(
        (l) =>
          (l.summary || "").toLowerCase().includes(q) ||
          (l.adminName || "").toLowerCase().includes(q) ||
          (l.entityId || "").toLowerCase().includes(q)
      );
    }

    return { items: list, total: list.length };
  },

  // ============================================================================
  // 7. Media Library
  // ============================================================================
  getAdminMedia(token, params = {}) {
    requireAnyAdminPermission(token, [
      "media:manage",
      "products:manage",
      "banners:manage",
      "blog:manage",
    ]);

    const media = getCollection("media") || [];
    const products = getCollection("products") || [];
    const banners = getCollection("banners") || [];
    const posts = getCollection("posts") || [];

    const enriched = media
      .map((item) => ({
        ...item,
        usageCount: computeMediaUsageCount(item.url, products, banners, posts),
      }))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const folderCounts = {
      all: enriched.length,
      products: enriched.filter((m) => m.folder === "products").length,
      banners: enriched.filter((m) => m.folder === "banners").length,
      blog: enriched.filter((m) => m.folder === "blog").length,
      general: enriched.filter((m) => m.folder === "general").length,
    };

    const totalSizeBytes = enriched.reduce(
      (sum, m) => sum + (Number(m.size) || 0),
      0
    );

    let list = enriched;
    const folder = (params.folder || "all").toString();
    if (folder && folder !== "all") {
      list = list.filter((m) => m.folder === folder);
    }

    const q = (params.q || "").toString().trim().toLowerCase();
    if (q) {
      list = list.filter(
        (m) =>
          (m.title || "").toLowerCase().includes(q) ||
          (m.fileName || "").toLowerCase().includes(q) ||
          (m.alt || "").toLowerCase().includes(q) ||
          (m.url || "").toLowerCase().includes(q)
      );
    }

    return {
      items: list,
      total: list.length,
      totalSizeBytes,
      folderCounts,
    };
  },

  uploadMedia(token, body = {}) {
    const admin = requireAnyAdminPermission(token, [
      "media:manage",
      "products:manage",
      "banners:manage",
      "blog:manage",
    ]);

    const url = (body.url || "").toString().trim();
    if (!url) {
      throw new ApiError({
        status: 400,
        code: "INVALID_MEDIA",
        message: "داده تصویر نامعتبر است",
      });
    }

    const allowedFolders = ["products", "banners", "blog", "general"];
    const folder = allowedFolders.includes(body.folder) ? body.folder : "products";
    const fileName = (body.fileName || `image-${Date.now()}.webp`).toString().trim();
    const title =
      (body.title || "").toString().trim() ||
      fileName.replace(/\.[^.]+$/, "") ||
      "تصویر جدید";
    const alt = (body.alt || title).toString().trim();

    const newItem = {
      id: `med_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      fileName,
      url,
      mimeType: (body.mimeType || "image/webp").toString(),
      size: Math.max(0, Number(body.size) || 0),
      width: Math.max(0, Number(body.width) || 0),
      height: Math.max(0, Number(body.height) || 0),
      folder,
      alt,
      createdAt: new Date().toISOString(),
    };

    const media = getCollection("media") || [];
    media.unshift(newItem);
    setCollection("media", media);

    appendAuditLog(admin, {
      action: "upload",
      entity: "media",
      entityId: newItem.id,
      summary: `آپلود تصویر جدید در کتابخانه رسانه: ${newItem.title} (${newItem.folder})`,
    });

    return { ...newItem, usageCount: 0 };
  },

  updateMedia(token, mediaId, body = {}) {
    const admin = requireAdminPermission(token, "media:manage");
    const media = getCollection("media") || [];
    const idx = media.findIndex((m) => m.id === mediaId);
    if (idx === -1) {
      throw new ApiError({
        status: 404,
        code: "MEDIA_NOT_FOUND",
        message: "فایل رسانه مورد نظر یافت نشد",
      });
    }

    const current = media[idx];
    const allowedFolders = ["products", "banners", "blog", "general"];
    const nextTitle =
      body.title !== undefined
        ? body.title.toString().trim() || current.title
        : current.title;

    const updated = {
      ...current,
      title: nextTitle,
      alt: body.alt !== undefined ? body.alt.toString().trim() : current.alt,
      folder:
        body.folder && allowedFolders.includes(body.folder)
          ? body.folder
          : current.folder,
      updatedAt: new Date().toISOString(),
    };

    media[idx] = updated;
    setCollection("media", media);

    appendAuditLog(admin, {
      action: "update",
      entity: "media",
      entityId: mediaId,
      summary: `ویرایش مشخصات تصویر: ${updated.title}`,
    });

    return updated;
  },

  deleteMedia(token, mediaId) {
    const admin = requireAdminPermission(token, "media:manage");
    const media = getCollection("media") || [];
    const target = media.find((m) => m.id === mediaId);
    if (!target) {
      throw new ApiError({
        status: 404,
        code: "MEDIA_NOT_FOUND",
        message: "فایل رسانه مورد نظر یافت نشد",
      });
    }

    const products = getCollection("products") || [];
    const banners = getCollection("banners") || [];
    const posts = getCollection("posts") || [];
    const usageCount = computeMediaUsageCount(target.url, products, banners, posts);

    if (usageCount > 0) {
      throw new ApiError({
        status: 409,
        code: "MEDIA_IN_USE",
        message: `این تصویر در ${formatNumberFa(usageCount)} محصول، بنر یا مقاله استفاده شده است و ابتدا باید جایگزین شود.`,
      });
    }

    setCollection(
      "media",
      media.filter((m) => m.id !== mediaId)
    );

    appendAuditLog(admin, {
      action: "delete",
      entity: "media",
      entityId: mediaId,
      summary: `حذف تصویر از کتابخانه رسانه: ${target.title}`,
    });

    return { deletedId: mediaId };
  },
};

function computeMediaUsageCount(url, products, banners, posts) {
  let count = 0;
  products.forEach((p) => {
    if (Array.isArray(p.images) && p.images.includes(url)) count += 1;
  });
  banners.forEach((b) => {
    if (b.image === url) count += 1;
  });
  posts.forEach((post) => {
    if (post.coverImage === url) count += 1;
  });
  return count;
}

function formatNumberFa(n) {
  return Number(n || 0).toLocaleString("fa-IR");
}
