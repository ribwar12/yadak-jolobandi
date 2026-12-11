export const ADMIN_PERMISSIONS = [
  {
    key: "dashboard:view",
    label: "پیشخوان و آمار فروش",
    description: "مشاهده خلاصه فروش، سفارش‌های فوری و هشدار کسری انبار",
  },
  {
    key: "pricing:manage",
    label: "ویرایش سریع قیمت و انبار",
    description: "دسترسی به میز قیمت‌گذاری سریع، تغییر گروهی نرخ و موجودی",
  },
  {
    key: "products:manage",
    label: "مدیریت محصولات و پک‌ها",
    description: "افزودن، ویرایش، فعال‌سازی و حذف قطعات و پک‌های جلوبندی",
  },
  {
    key: "orders:manage",
    label: "مدیریت سفارش‌ها و ارسال",
    description: "بررسی سفارش‌ها، تغییر وضعیت ارسال، ثبت کد رهگیری و بازگشت موجودی",
  },
  {
    key: "catalog:manage",
    label: "مدیریت خودروها، دسته‌ها و برندها",
    description: "افزودن و ویرایش مدل‌های خودرو، دسته‌بندی قطعات و برندها",
  },
  {
    key: "customers:view",
    label: "مشاهده مشتریان",
    description: "دسترسی به فهرست خریداران، آدرس‌ها و سوابق سفارش مشتریان",
  },
  {
    key: "settings:manage",
    label: "تنظیمات و کلید نوسان بازار",
    description: "تغییر کلید اضطراری نوسان بازار، هزینه‌های ارسال و اطلاعات تماس",
  },
  {
    key: "admins:manage",
    label: "مدیریت مدیران و سطوح دسترسی",
    description: "تعریف مدیر جدید، تغییر نقش‌ها، فعال/غیرفعال‌سازی و تعیین دسترسی‌ها",
  },
];

export const ALL_ADMIN_PERMISSION_KEYS = ADMIN_PERMISSIONS.map((p) => p.key);

export const ADMIN_ROLE_PRESETS = {
  super_admin: {
    key: "super_admin",
    label: "مدیر ارشد (دسترسی کامل)",
    description: "دسترسی کامل به تمام بخش‌های پنل و مدیریت مدیران",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-200",
    permissions: ALL_ADMIN_PERMISSION_KEYS,
  },
  operations_manager: {
    key: "operations_manager",
    label: "مدیر عملیات و فروش",
    description: "مدیریت کامل سفارش‌ها، محصولات، قیمت‌ها، کاتالوگ و مشتریان",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
    permissions: [
      "dashboard:view",
      "pricing:manage",
      "products:manage",
      "orders:manage",
      "catalog:manage",
      "customers:view",
    ],
  },
  pricing_manager: {
    key: "pricing_manager",
    label: "مسئول قیمت‌گذاری و کاتالوگ",
    description: "ویرایش سریع قیمت‌ها، مدیریت محصولات و کاتالوگ خودروها",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    permissions: [
      "dashboard:view",
      "pricing:manage",
      "products:manage",
      "catalog:manage",
    ],
  },
  warehouse_operator: {
    key: "warehouse_operator",
    label: "مسئول انبار و ارسال",
    description: "مشاهده پیشخوان، پردازش سفارش‌ها، ثبت کد رهگیری و تماس با مشتری",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
    permissions: ["dashboard:view", "orders:manage", "customers:view"],
  },
  custom: {
    key: "custom",
    label: "دسترسی سفارشی",
    description: "ترکیب دلخواه از دسترسی‌های پنل مدیریت",
    badgeClass: "bg-slate-100 text-slate-800 border-slate-300",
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
  // Legacy mock admin users without an explicit permissions array default to full access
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
  { href: "/admin/quick-pricing", permission: "pricing:manage" },
  { href: "/admin/products", permission: "products:manage" },
  { href: "/admin/orders", permission: "orders:manage" },
  { href: "/admin/catalog", permission: "catalog:manage" },
  { href: "/admin/customers", permission: "customers:view" },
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
