export const ADMIN_PERMISSIONS = [
  {
    key: "dashboard:view",
    label: "پیشخوان و آمار فروش",
    description: "مشاهده خلاصه فروش، سفارش‌های فوری و هشدار کسری انبار",
  },
  {
    key: "pricing:manage",
    label: "مدیریت انبار",
    description: "مدیریت موجودی انبار، شارژ کالا، ویرایش قیمت‌ها و تغییر گروهی نرخ",
  },
  {
    key: "products:manage",
    label: "مدیریت محصولات و پک‌ها",
    description: "افزودن، ویرایش، فعال‌سازی و حذف قطعات و پک‌های جلوبندی",
  },
  {
    key: "media:manage",
    label: "کتابخانه رسانه و تصاویر",
    description: "آپلود، دسته‌بندی، ویرایش مشخصات و حذف تصاویر محصولات و بنرها",
  },
  {
    key: "orders:manage",
    label: "مدیریت سفارش‌ها",
    description: "بررسی سفارش‌ها، تغییر وضعیت ارسال، ثبت کد رهگیری و بازگشت موجودی",
  },
  {
    key: "reviews:manage",
    label: "مدیریت نظرات مشتریان",
    description: "بررسی، تایید، رد و پاسخ رسمی فروشگاه به دیدگاه‌های خریداران",
  },
  {
    key: "catalog:manage",
    label: "مدیریت خودروها، دسته‌ها و برندها",
    description: "افزودن و ویرایش مدل‌های خودرو، دسته‌بندی قطعات و برندها",
  },
  {
    key: "customers:view",
    label: "مدیریت و پرونده مشتریان",
    description: "دسترسی به فهرست خریداران، آدرس‌ها و سوابق سفارش",
  },
  {
    key: "banners:manage",
    label: "بنرها و اسلایدر صفحه اصلی",
    description: "مدیریت اسلایدهای هیرو، ترتیب نمایش و لینک دکمه‌های صفحه اول",
  },
  {
    key: "blog:manage",
    label: "مقالات و راهنمای فنی",
    description: "نگارش و انتشار راهنماهای عیب‌یابی و نصب قطعات جلوبندی",
  },
  {
    key: "reports:view",
    label: "گزارش‌های فروش و مالی",
    description: "مشاهده تحلیل فروش، پرفروش‌ترین قطعات، استان‌ها و خروجی حسابداری",
  },
  {
    key: "audit:view",
    label: "لاگ فعالیت مدیران",
    description: "مشاهده تاریخچه تغییرات حساس قیمت، سفارش‌ها، تخفیف‌ها و تنظیمات",
  },
  {
    key: "settings:manage",
    label: "تنظیمات و قالب پیامک‌ها",
    description: "کلید اضطراری نوسان بازار، هزینه‌های ارسال، اطلاعات تماس و قالب پیامک",
  },
  {
    key: "admins:manage",
    label: "مدیریت مدیران و سطوح دسترسی",
    description: "تعریف مدیر جدید، تغییر نقش‌ها، فعال/غیرفعال‌سازی و تعیین دسترسی‌ها",
  },
];

export const ALL_ADMIN_PERMISSION_KEYS = ADMIN_PERMISSIONS.map((p) => p.key);

export const ADMIN_PERMISSION_GROUPS = [
  {
    key: "daily",
    label: "کارهای روزانه",
    keys: ["dashboard:view", "orders:manage", "pricing:manage"],
  },
  {
    key: "catalog",
    label: "کالا و فروش",
    keys: ["products:manage", "media:manage", "catalog:manage"],
  },
  {
    key: "content",
    label: "مشتری و محتوا",
    keys: ["customers:view", "reviews:manage", "banners:manage", "blog:manage"],
  },
  {
    key: "system",
    label: "گزارش و سیستم",
    keys: ["reports:view", "admins:manage", "audit:view", "settings:manage"],
  },
].map((group) => ({
  ...group,
  items: group.keys
    .map((key) => ADMIN_PERMISSIONS.find((p) => p.key === key))
    .filter(Boolean),
}));

export const ADMIN_ROLE_PRESETS = {
  super_admin: {
    key: "super_admin",
    label: "مدیر ارشد (دسترسی کامل)",
    description: "دسترسی کامل به تمام بخش‌های پنل، گزارش‌ها، لاگ‌ها و مدیریت مدیران",
    badgeClass: "border-transparent bg-orange-50 text-orange-800",
    permissions: ALL_ADMIN_PERMISSION_KEYS,
  },
  operations_manager: {
    key: "operations_manager",
    label: "مدیر عملیات و فروش",
    description:
      "مدیریت سفارش‌ها، محصولات، قیمت‌ها، نظرات، بنرها، مقالات و گزارش‌ها",
    badgeClass: "border-transparent bg-indigo-50 text-indigo-800",
    permissions: [
      "dashboard:view",
      "pricing:manage",
      "products:manage",
      "media:manage",
      "orders:manage",
      "reviews:manage",
      "catalog:manage",
      "customers:view",
      "banners:manage",
      "blog:manage",
      "reports:view",
    ],
  },
  pricing_manager: {
    key: "pricing_manager",
    label: "مسئول قیمت‌گذاری و کاتالوگ",
    description: "مدیریت انبار و قیمت‌ها، محصولات و کاتالوگ خودروها",
    badgeClass: "border-transparent bg-amber-50 text-amber-800",
    permissions: [
      "dashboard:view",
      "pricing:manage",
      "products:manage",
      "media:manage",
      "catalog:manage",
    ],
  },
  warehouse_operator: {
    key: "warehouse_operator",
    label: "مسئول انبار و ارسال",
    description: "مشاهده پیشخوان، مدیریت موجودی انبار، پردازش سفارش‌ها و تماس با مشتری",
    badgeClass: "border-transparent bg-sky-50 text-sky-800",
    permissions: ["dashboard:view", "orders:manage", "pricing:manage", "customers:view"],
  },
  custom: {
    key: "custom",
    label: "دسترسی سفارشی",
    description: "ترکیب دلخواه از دسترسی‌های پنل مدیریت",
    badgeClass: "border-transparent bg-slate-100 text-slate-800",
    permissions: [],
  },
};

export function isAdminUser(user) {
  return Boolean(user && user.role === "admin");
}

export function getUserPermissions(user) {
  if (!isAdminUser(user)) return [];
  if (user.adminRole === "super_admin") {
    return ALL_ADMIN_PERMISSION_KEYS;
  }
  if (Array.isArray(user.permissions)) {
    return user.permissions.filter((p) => ALL_ADMIN_PERMISSION_KEYS.includes(p));
  }
  return ALL_ADMIN_PERMISSION_KEYS;
}

export function hasAdminPermission(user, permission) {
  if (!isAdminUser(user)) return false;
  if (!permission) return true;
  return getUserPermissions(user).includes(permission);
}

export function hasAnyAdminPermission(user, permissions = []) {
  if (!isAdminUser(user)) return false;
  if (!Array.isArray(permissions) || permissions.length === 0) return true;
  const userPerms = getUserPermissions(user);
  return permissions.some((p) => userPerms.includes(p));
}

const ROUTE_PERMISSION_PRIORITY = [
  { href: "/admin", permission: "dashboard:view" },
  { href: "/admin/inventory", permission: "pricing:manage" },
  { href: "/admin/products", permission: "products:manage" },
  { href: "/admin/media", permission: "media:manage" },
  { href: "/admin/orders", permission: "orders:manage" },
  { href: "/admin/reviews", permission: "reviews:manage" },
  { href: "/admin/catalog", permission: "catalog:manage" },
  { href: "/admin/customers", permission: "customers:view" },
  { href: "/admin/banners", permission: "banners:manage" },
  { href: "/admin/blog", permission: "blog:manage" },
  { href: "/admin/reports", permission: "reports:view" },
  { href: "/admin/audit-logs", permission: "audit:view" },
  { href: "/admin/admins", permission: "admins:manage" },
  { href: "/admin/settings", permission: "settings:manage" },
];

export function getFirstAllowedAdminRoute(user) {
  const match = ROUTE_PERMISSION_PRIORITY.find((item) =>
    hasAdminPermission(user, item.permission)
  );
  return match ? match.href : "/";
}

export function getAdminRoleMeta(adminRole) {
  return ADMIN_ROLE_PRESETS[adminRole] || ADMIN_ROLE_PRESETS.custom;
}
