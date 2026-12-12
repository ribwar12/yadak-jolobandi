import { ApiError } from "@/lib/api-error";
import {
  DB_VERSION,
  SEED_AUDIT_LOGS,
  SEED_BANNERS,
  SEED_BRANDS,
  SEED_CARS,
  SEED_CAR_FAMILIES,
  SEED_CATEGORIES,
  SEED_DISCOUNTS,
  SEED_MANUFACTURERS,
  SEED_MEDIA,
  SEED_ORDERS,
  SEED_POSTS,
  SEED_PRODUCTS,
  SEED_PROVINCES,
  SEED_REVIEWS,
  SEED_SETTINGS,
  SEED_USERS,
} from "./seed-data";

const STORAGE_KEYS = {
  version: "yadak_db_version",
  products: "yadak_products",
  users: "yadak_users",
  orders: "yadak_orders",
  settings: "yadak_settings",
  cars: "yadak_cars",
  carFamilies: "yadak_car_families",
  manufacturers: "yadak_manufacturers",
  categories: "yadak_categories",
  brands: "yadak_brands",
  discounts: "yadak_discounts",
  reviews: "yadak_reviews",
  banners: "yadak_banners",
  posts: "yadak_posts",
  auditLogs: "yadak_audit_logs",
  media: "yadak_media",
};

const IN_MEMORY_FALLBACK = {
  products: SEED_PRODUCTS,
  users: SEED_USERS,
  orders: SEED_ORDERS,
  settings: SEED_SETTINGS,
  cars: SEED_CARS,
  carFamilies: SEED_CAR_FAMILIES,
  manufacturers: SEED_MANUFACTURERS,
  categories: SEED_CATEGORIES,
  brands: SEED_BRANDS,
  provinces: SEED_PROVINCES,
  discounts: SEED_DISCOUNTS,
  reviews: SEED_REVIEWS,
  banners: SEED_BANNERS,
  posts: SEED_POSTS,
  auditLogs: SEED_AUDIT_LOGS,
  media: SEED_MEDIA,
};

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function isBrowser() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function ensureSeeded() {
  if (!isBrowser()) return;

  try {
    const currentVersion = window.localStorage.getItem(STORAGE_KEYS.version);
    if (currentVersion !== DB_VERSION) {
      window.localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(SEED_PRODUCTS));
      window.localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(SEED_USERS));
      window.localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(SEED_ORDERS));
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(SEED_SETTINGS));
      window.localStorage.setItem(STORAGE_KEYS.cars, JSON.stringify(SEED_CARS));
      window.localStorage.setItem(STORAGE_KEYS.carFamilies, JSON.stringify(SEED_CAR_FAMILIES));
      window.localStorage.setItem(STORAGE_KEYS.manufacturers, JSON.stringify(SEED_MANUFACTURERS));
      window.localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(SEED_CATEGORIES));
      window.localStorage.setItem(STORAGE_KEYS.brands, JSON.stringify(SEED_BRANDS));
      window.localStorage.setItem(STORAGE_KEYS.discounts, JSON.stringify(SEED_DISCOUNTS));
      window.localStorage.setItem(STORAGE_KEYS.reviews, JSON.stringify(SEED_REVIEWS));
      window.localStorage.setItem(STORAGE_KEYS.banners, JSON.stringify(SEED_BANNERS));
      window.localStorage.setItem(STORAGE_KEYS.posts, JSON.stringify(SEED_POSTS));
      window.localStorage.setItem(STORAGE_KEYS.auditLogs, JSON.stringify(SEED_AUDIT_LOGS));
      window.localStorage.setItem(STORAGE_KEYS.media, JSON.stringify(SEED_MEDIA));
      window.localStorage.setItem(STORAGE_KEYS.version, DB_VERSION);
    }
  } catch (err) {
    console.error("Failed to seed localStorage:", err);
  }
}

export function getCollection(name) {
  if (name === "provinces") {
    return clone(SEED_PROVINCES);
  }

  if (!isBrowser()) {
    return clone(IN_MEMORY_FALLBACK[name] ?? null);
  }

  ensureSeeded();

  try {
    const storageKey = STORAGE_KEYS[name];
    if (!storageKey) return clone(IN_MEMORY_FALLBACK[name] ?? null);
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return clone(IN_MEMORY_FALLBACK[name] ?? null);
    return JSON.parse(raw);
  } catch {
    return clone(IN_MEMORY_FALLBACK[name] ?? null);
  }
}

export function setCollection(name, data) {
  if (!isBrowser()) return data;

  ensureSeeded();

  const storageKey = STORAGE_KEYS[name];
  if (storageKey) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(data));
    } catch (err) {
      if (err?.name === "QuotaExceededError" || err?.code === 22) {
        throw new ApiError({
          status: 413,
          code: "STORAGE_QUOTA_EXCEEDED",
          message:
            "حافظه مرورگر برای ذخیره تصاویر بیشتر پر شده است. لطفاً چند تصویر بلااستفاده را حذف کنید یا تصویر کم‌حجم‌تر آپلود کنید.",
        });
      }
      throw err;
    }
  }
  return clone(data);
}

export function resetMockDb() {
  if (!isBrowser()) return;
  Object.values(STORAGE_KEYS).forEach((key) => window.localStorage.removeItem(key));
  ensureSeeded();
}

export function simulateNetworkDelay(ms = 180) {
  if (!isBrowser()) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}
