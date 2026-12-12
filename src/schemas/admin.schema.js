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
    wholesalePrice: optionalInt,
    stock: requiredInt("موجودی انبار باید عدد معتبر باشد").refine(
      (v) => v >= 0,
      "موجودی انبار نمی‌تواند منفی باشد"
    ),
    position: z.string().trim().min(2, "موقعیت نصب قطعه الزامی است"),
    warranty: z.string().trim().min(2, "توضیح گارانتی الزامی است"),
    images: z
      .array(z.string().trim().min(1))
      .min(1, "حداقل یک تصویر برای محصول انتخاب کنید"),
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
  )
  .refine(
    (data) =>
      data.wholesalePrice === null ||
      (data.wholesalePrice > 0 && data.wholesalePrice < data.price),
    {
      message: "قیمت همکار باید بزرگ‌تر از صفر و کمتر از قیمت اصلی باشد",
      path: ["wholesalePrice"],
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
  smsSettings: z
    .object({
      enabled: z.boolean().default(true),
      providerName: z.string().trim().min(2, "نام سرویس‌دهنده پیامک الزامی است"),
      senderNumber: z.preprocess(
        cleanDigits,
        z.string().trim().min(3, "شماره خط ارسال الزامی است")
      ),
      adminAlertPhone: z.preprocess(
        cleanDigits,
        z.string().regex(/^09\d{9}$/, "شماره موبایل هشدار مدیر نامعتبر است")
      ),
      templates: z.object({
        orderCreated: z.string().trim().min(10, "متن پیامک ثبت سفارش الزامی است"),
        orderShipped: z.string().trim().min(10, "متن پیامک ارسال سفارش الزامی است"),
        orderCancelled: z.string().trim().min(10, "متن پیامک لغو سفارش الزامی است"),
        lowStockAdmin: z.string().trim().min(10, "متن پیامک کسری انبار الزامی است"),
      }),
    })
    .optional(),
});

export const adminDiscountSchema = z
  .object({
    code: z.preprocess(
      cleanDigits,
      z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z0-9_-]{3,24}$/, "کد تخفیف باید ۳ تا ۲۴ کاراکتر انگلیسی/عدد باشد")
    ),
    title: z.string().trim().min(2, "عنوان کد تخفیف الزامی است"),
    type: z.enum(["percent", "fixed"]),
    value: requiredInt("مقدار تخفیف باید عدد صحیح باشد").refine(
      (v) => v > 0,
      "مقدار تخفیف باید بزرگ‌تر از صفر باشد"
    ),
    maxDiscountAmount: optionalInt,
    minOrderAmount: requiredInt("حداقل مبلغ خرید نامعتبر است")
      .refine((v) => v >= 0, "حداقل خرید نمی‌تواند منفی باشد")
      .default(0),
    usageLimit: optionalInt,
    expiresAt: z.string().trim().optional().default(""),
    isActive: z.boolean().default(true),
  })
  .refine((d) => (d.type === "percent" ? d.value <= 90 : true), {
    message: "درصد تخفیف حداکثر ۹۰ درصد می‌تواند باشد",
    path: ["value"],
  });

export const adminBannerSchema = z.object({
  tag: z.string().trim().optional().default(""),
  title: z.string().trim().min(2, "عنوان بنر الزامی است"),
  subtitle: z.string().trim().optional().default(""),
  ctaLabel: z.string().trim().min(2, "متن دکمه بنر الزامی است"),
  href: z.string().trim().min(1, "لینک مقصد الزامی است"),
  image: z.string().trim().min(1, "مسیر تصویر بنر الزامی است"),
  imageAlt: z.string().trim().optional().default(""),
  sortOrder: requiredInt("ترتیب نمایش باید عدد باشد").refine(
    (v) => v >= 1,
    "ترتیب نمایش حداقل ۱ است"
  ),
  isActive: z.boolean().default(true),
});

export const adminPostSchema = z.object({
  title: z.string().trim().min(3, "عنوان مقاله باید حداقل ۳ کاراکتر باشد"),
  slug: z.preprocess(cleanDigits, z.string().trim().optional().default("")),
  category: z.string().trim().min(2, "دسته‌بندی مقاله الزامی است"),
  excerpt: z.string().trim().min(10, "خلاصه مقاله حداقل ۱۰ کاراکتر باشد"),
  content: z.string().trim().min(20, "متن کامل مقاله حداقل ۲۰ کاراکتر باشد"),
  coverImage: z.string().trim().min(1, "تصویر شاخص الزامی است"),
  authorName: z.string().trim().min(2, "نام نویسنده الزامی است"),
  readingMinutes: requiredInt("زمان مطالعه باید عدد باشد").refine(
    (v) => v >= 1,
    "حداقل ۱ دقیقه"
  ),
  metaTitle: z.string().trim().optional().default(""),
  metaDescription: z.string().trim().optional().default(""),
  status: z.enum(["published", "draft"]),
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
