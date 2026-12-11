import { z } from "zod";
import { toEnglishDigits } from "@/lib/utils";

const cleanDigits = (val) =>
  typeof val === "string" ? toEnglishDigits(val.trim()) : val;

const requiredInt = (message) =>
  z.preprocess((val) => {
    const cleaned = cleanDigits(val);
    if (cleaned === "" || cleaned === null || cleaned === undefined) return NaN;
    return Number(cleaned);
  }, z.number({ invalid_type_error: message }).int("مقدار باید عدد صحیح باشد"));

const optionalInt = z.preprocess((val) => {
  const cleaned = cleanDigits(val);
  if (cleaned === "" || cleaned === null || cleaned === undefined) return null;
  return Number(cleaned);
}, z.number({ invalid_type_error: "عدد نامعتبر است" }).int("مقدار باید عدد صحیح باشد").nullable());

export const adminProductSchema = z
  .object({
    title: z.string().trim().min(3, "عنوان قطعه باید حداقل ۳ کاراکتر باشد"),
    sku: z.preprocess(
      cleanDigits,
      z.string().trim().min(2, "کد فنی (SKU) الزامی است")
    ),
    slug: z.preprocess(cleanDigits, z.string().trim().optional().default("")),
    categoryId: z.string().min(1, "انتخاب دسته‌بندی الزامی است"),
    brandId: z.string().min(1, "انتخاب برند الزامی است"),
    price: requiredInt("قیمت اصلی باید عدد معتبر باشد").refine(
      (v) => v > 0,
      "قیمت اصلی باید بزرگ‌تر از صفر باشد"
    ),
    discountPrice: optionalInt,
    stock: requiredInt("موجودی انبار باید عدد معتبر باشد").refine(
      (v) => v >= 0,
      "موجودی انبار نمی‌تواند منفی باشد"
    ),
    position: z.string().trim().min(2, "موقعیت نصب قطعه الزامی است"),
    warranty: z.string().trim().min(2, "توضیح گارانتی الزامی است"),
    imageUrl: z.string().trim().min(1, "تصویر محصول الزامی است"),
    compatibleCarIds: z
      .array(z.string())
      .min(1, "حداقل یک خودروی سازگار باید انتخاب شود"),
    isBundle: z.boolean().default(false),
    bundleItems: z.array(z.string()).default([]),
    specifications: z
      .array(
        z.object({
          label: z.string().trim(),
          value: z.string().trim(),
        })
      )
      .default([]),
    isFeatured: z.boolean().default(false),
    isActive: z.boolean().default(true),
  })
  .refine(
    (data) =>
      data.discountPrice === null ||
      (data.discountPrice > 0 && data.discountPrice < data.price),
    {
      message: "قیمت تخفیف‌خورده باید بزرگ‌تر از صفر و کمتر از قیمت اصلی باشد",
      path: ["discountPrice"],
    }
  );

export const adminOrderUpdateSchema = z.object({
  status: z.enum(["pending_payment", "processing", "shipped", "delivered", "cancelled"]),
  postalTrackingCode: z.preprocess(cleanDigits, z.string().trim().optional().default("")),
  adminNote: z.string().trim().optional().default(""),
  restoreStock: z.boolean().default(false),
});

export const adminCarSchema = z.object({
  familyId: z.string().min(1, "انتخاب خانواده خودرو الزامی است"),
  name: z.string().trim().min(2, "نام مدل خودرو باید حداقل ۲ کاراکتر باشد"),
  slug: z.preprocess(cleanDigits, z.string().trim().optional().default("")),
  engine: z.string().trim().min(2, "مشخصات موتور را وارد کنید"),
  years: z.string().trim().min(2, "بازه سال ساخت را وارد کنید"),
});

export const adminCategorySchema = z.object({
  name: z.string().trim().min(2, "نام دسته‌بندی الزامی است"),
  slug: z.preprocess(cleanDigits, z.string().trim().optional().default("")),
  description: z.string().trim().optional().default(""),
  iconName: z.string().trim().default("Package"),
});

export const adminBrandSchema = z.object({
  name: z.string().trim().min(2, "نام برند الزامی است"),
  slug: z.preprocess(cleanDigits, z.string().trim().optional().default("")),
  country: z.string().trim().min(2, "کشور یا مبدا تولید را وارد کنید"),
  isOriginalCompany: z.boolean().default(false),
});

export const adminSettingsSchema = z.object({
  storeName: z.string().trim().min(2, "نام فروشگاه الزامی است"),
  storeSubtitle: z.string().trim().min(2, "زیرعنوان فروشگاه الزامی است"),
  supportPhone: z.string().trim().min(4, "شماره پشتیبانی الزامی است"),
  supportPhoneRaw: z.preprocess(
    cleanDigits,
    z.string().trim().min(4, "شماره خام تماس الزامی است")
  ),
  whatsappPhone: z.string().trim().min(4, "شماره واتساپ الزامی است"),
  address: z.string().trim().min(5, "نشانی فروشگاه الزامی است"),
  workingHours: z.string().trim().min(3, "ساعات کاری الزامی است"),
  topAnnouncementText: z.string().trim().optional().default(""),
  heroBannerTitle: z.string().trim().min(3, "تیتر بنر اصلی الزامی است"),
  heroBannerSubtitle: z.string().trim().min(3, "زیرتیتر بنر اصلی الزامی است"),
  freeShippingThreshold: requiredInt("سقف ارسال رایگان باید عدد معتبر باشد").refine(
    (v) => v >= 0,
    "مبلغ نمی‌تواند منفی باشد"
  ),
  shippingMethods: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().trim().min(2, "عنوان روش ارسال الزامی است"),
        description: z.string().trim().min(2, "توضیح روش ارسال الزامی است"),
        baseCost: requiredInt("هزینه پایه باید عدد معتبر باشد").refine(
          (v) => v >= 0,
          "هزینه ارسال نمی‌تواند منفی باشد"
        ),
        badge: z.string().trim().optional().default(""),
      })
    )
    .min(1),
  priceUpdateMode: z.boolean().default(false),
  priceUpdateMessage: z.string().trim().min(5, "متن پیام نوسان بازار الزامی است"),
});

const adminStaffBaseFields = {
  fullName: z.string().trim().min(2, "نام و نام خانوادگی مدیر حداقل ۲ کاراکتر است"),
  username: z.string().trim().min(3, "نام کاربری حداقل ۳ کاراکتر است"),
  phone: z.preprocess(
    cleanDigits,
    z.string().regex(/^09\d{9}$/, "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود")
  ),
  adminRole: z.enum([
    "super_admin",
    "operations_manager",
    "pricing_manager",
    "warehouse_operator",
    "custom",
  ]),
  permissions: z.array(z.string()).min(1, "حداقل یک سطح دسترسی باید انتخاب شود"),
  isActive: z.boolean().default(true),
};

export const adminStaffCreateSchema = z.object({
  ...adminStaffBaseFields,
  password: z.string().min(6, "رمز عبور باید حداقل ۶ کاراکتر باشد"),
});

export const adminStaffUpdateSchema = z.object({
  ...adminStaffBaseFields,
  password: z
    .string()
    .optional()
    .default("")
    .refine(
      (val) => val.length === 0 || val.length >= 6,
      "در صورت تغییر، رمز عبور باید حداقل ۶ کاراکتر باشد"
    ),
});
