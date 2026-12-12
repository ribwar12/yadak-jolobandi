export const queryKeys = {
  products: {
    all: ["products"],
    list: (filters) => ["products", "list", filters || {}],
    detail: (slug) => ["products", "detail", slug],
    reviews: (slug) => ["products", "reviews", slug],
  },
  catalog: {
    cars: ["catalog", "cars"],
    categories: ["catalog", "categories"],
    brands: ["catalog", "brands"],
    provinces: ["catalog", "provinces"],
    banners: ["catalog", "banners"],
  },
  blog: {
    all: ["blog"],
    list: (filters) => ["blog", "list", filters || {}],
    detail: (slug) => ["blog", "detail", slug],
  },
  orders: {
    all: ["orders"],
    my: ["orders", "my"],
    detail: (id) => ["orders", "detail", id],
  },
  settings: ["settings"],
  user: {
    profile: ["user", "profile"],
    addresses: ["user", "addresses"],
  },
  admin: {
    all: ["admin"],
    dashboard: ["admin", "dashboard"],
    products: (filters) => ["admin", "products", filters || {}],
    orders: (filters) => ["admin", "orders", filters || {}],
    customers: (filters) => ["admin", "customers", filters || {}],
    admins: (filters) => ["admin", "admins", filters || {}],
    reviews: (filters) => ["admin", "reviews", filters || {}],
    banners: ["admin", "banners"],
    blog: (filters) => ["admin", "blog", filters || {}],
    reports: (filters) => ["admin", "reports", filters || {}],
    auditLogs: (filters) => ["admin", "auditLogs", filters || {}],
    media: (filters) => ["admin", "media", filters || {}],
  },
};
