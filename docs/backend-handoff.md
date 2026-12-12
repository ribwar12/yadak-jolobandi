# سند تحویل به تیم بک‌اند — اتصال API، امنیت و پنل مدیریت یدک‌جلوبندی

این سند راهنمای کامل پیاده‌سازی بک‌اند واقعی برای پروژه **یدک‌جلوبندی** است و ساختار داده‌ها، قرارداد Endpointهای پنل مدیریت (`/admin/*`)، معماری امنیت و جداسازی نقش‌ها، و چک‌لیست تست اتصال فرانت‌اند به بک‌اند را مشخص می‌کند.

> قرارداد بخش عمومی فروشگاه (Storefront) در فایل `docs/api-contract.md` موجود است و این سند تکمیل‌کننده آن برای **اتصال نهایی، امنیت و پنل مدیریت** است.

---

## ۱. نحوه اتصال فرانت‌اند به بک‌اند واقعی

تمامی درخواست‌های شبکه در فرانت‌اند (هم فروشگاه و هم پنل مدیریت) از یک نقطه واحد در `src/services/api-client.js` عبور می‌کنند.

### ۱.۱. متغیرهای محیطی برای خروج از حالت ماک
در زمان اتصال به سرور واقعی، در فایل `.env.local` (یا Environment Variables پروداکشن) مقادیر زیر تنظیم می‌شود:

```env
NEXT_PUBLIC_USE_MOCK=false
NEXT_PUBLIC_API_URL=https://api.yourdomain.ir/v1
```

با تغییر `NEXT_PUBLIC_USE_MOCK=false`:
- لایه ماک (`src/mocks/*`) به‌طور کامل غیرفعال می‌شود و تمام درخواست‌ها از طریق `fetch` به `NEXT_PUBLIC_API_URL` ارسال می‌شوند.
- تمامی امکانات آزمایشی (دکمه «ورود سریع با حساب مدیر» در `AuthGuard`، باکس اطلاعات حساب‌های آزمایشی در صفحه ورود و دکمه «بازنشانی داده‌های آزمایشی» در تنظیمات پنل) به‌صورت خودکار مخفی و غیرفعال می‌شوند.

### ۱.۲. استانداردهای عمومی درخواست و پاسخ
- **فرمت تمام مبالغ:** عدد صحیح (`integer`) به **تومان** (مثلاً `4490000`).
- **فرمت تاریخ‌ها:** رشته استاندارد `ISO 8601` با منطقه زمانی UTC (مثلاً `"2026-02-10T18:42:00Z"`).
- **ساختار یکسان خطاها (HTTP 4xx / 5xx):**
  ```json
  {
    "code": "INSUFFICIENT_STOCK",
    "message": "پیام خطای خوانا و فارسی برای نمایش مستقیم در Toast یا فرم",
    "details": null
  }
  ```
- **پیکربندی CORS در بک‌اند:**
  - `Access-Control-Allow-Origin`: دامنه دقیق فرانت‌اند (نباید `*` باشد اگر کوکی `HttpOnly` استفاده می‌شود).
  - `Access-Control-Allow-Credentials`: `true`
  - متدهای مجاز: `GET, POST, PATCH, PUT, DELETE, OPTIONS`
  - هدرهای مجاز: `Content-Type, Authorization`

### ۱.۳. دو نقطه تکمیلی در زمان اتصال نهایی
1. **درگاه پرداخت واقعی:** در ماک، `POST /orders` مقدار `paymentUrl: "/payment/mock-gateway?orderId=..."` برمی‌گرداند. در بک‌اند واقعی باید آدرس واقعی درگاه بانکی (شاپرک/زرین‌پال/زیبال) در `paymentUrl` برگردانده شود و نتیجه تراکنش در Callback سمت سرور تایید گردد.
2. **آپلود تصویر کالا:** در حال حاضر فرم محصول مسیر عکس را به‌صورت URL/Preset می‌گیرد. برای محیط واقعی، Endpoint زیر اضافه شود و آدرس فایل آپلودشده روی Object Storage (مثل آروان/S3) برگردانده شود:
   - `POST /admin/upload` (`multipart/form-data`, فیلد `file`) ← خروجی: `{ "url": "https://cdn.yourdomain.ir/products/..." }`.

---

## ۲. معماری امنیت و جداسازی کامل مدیر و مشتری

گارد فرانت‌اند (`src/components/shared/auth-guard.jsx`) فقط برای تجربه کاربری (UX) است و **هیچ اعتبار امنیتی ندارد**. امنیت واقعی باید در **لایه سرور** به شکل زیر پیاده‌سازی شود:

### ۲.۱. قفل کردن نقش کاربر (`role`) در ثبت‌نام و پروفایل
- هر کاربر فقط یکی از نقش‌های `customer` یا `admin` را دارد (در صورت نیاز به تفکیک کارمندان انبار و فروش، قابل توسعه به `SUPER_ADMIN`, `WAREHOUSE`, `PRICING`).
- در Endpointهای عمومی (`POST /auth/register`, `POST /auth/otp/verify`, `PATCH /me`) فیلد `role` **هرگز** نباید از Body درخواست خوانده شود؛ مقدار پیش‌فرض هنگام ساخت حساب همیشه سمت سرور روی `"customer"` قفل باشد.
- حساب‌های `admin` فقط از طریق Seed اولیه سرور، CLI مدیریت، یا توسط یک `SUPER_ADMIN` ساخته شوند.
- رمز عبور تمام کاربران باید با `argon2id` یا `bcrypt` (با cost مناسب) هش شود و هرگز در هیچ پاسخ API (حتی `GET /admin/customers`) برگردانده نشود.

### ۲.۲. نشست کاربری با کوکی `HttpOnly` به‌جای `localStorage`
- در نسخه ماک فعلی توکن در `localStorage` (`use-auth-store.js`) نگهداری می‌شود که در پروداکشن در برابر XSS آسیب‌پذیر است.
- در بک‌اند واقعی:
  - پس از لاگین موفق، توکن/Session ID داخل کوکی با فلگ‌های زیر ست شود:
    `HttpOnly; Secure; SameSite=Lax; Path=/`
  - استفاده از **Access Token کوتاه‌عمر + Refresh Token قابل ابطال (یا Session در Redis)** برای امکان خروج اجباری یا مسدودسازی لحظه‌ای ادمین.
  - همزمان در فرانت‌اند، گزینه `credentials: "include"` به `fetch` در `src/services/api-client.js` اضافه می‌شود.
  - در صورت تفاوت دامنه API و سایت، مکانیزم **CSRF Token** برای درخواست‌های تغییر وضعیت فعال شود.

### ۲.۳. Middleware اجباری سمت سرور روی `/admin/*` و تنظیمات
- یک Middleware سراسری روی **تمامی** مسیرهای `/admin/*` و `PATCH /settings` (و `PUT /settings`) قرار بگیرد:
  1. نشست/توکن کاربر را سمت سرور اعتبارسنجی کند (در صورت نامعتبر یا منقضی بودن: `401 UNAUTHORIZED`).
  2. نقش کاربر را از دیتابیس/کش سشن بخواند (نه از ورودی کلاینت)؛ اگر `role !== "admin"` بود، بلافاصله `403 FORBIDDEN` برگرداند.
- به‌عنوان لایه محافظتی اضافه در Next.js پروداکشن، یک `middleware.js` سمت سرور Next.js نیز مسیرهای `/admin/:path*` را پیش از رندر شدن چک کند تا حتی HTML اولیه پنل برای کاربر غیرمجاز ارسال نشود.

### ۲.۴. سخت‌گیری‌های تکمیلی پنل مدیریت
- **Rate Limiting:** محدودیت تعداد درخواست بر اساس IP و شماره موبایل روی مسیرهای `/auth/login`، `/auth/otp/request` و `/auth/otp/verify` (مثلاً حداکثر ۵ تلاش ناموفق در ۱۰ دقیقه).
- **ورود دومرحله‌ای (2FA) برای مدیر:** پیشنهاد می‌شود برای نقش `admin` علاوه بر نام کاربری/رمز عبور، تایید کد OTP پیامکی هم اجباری شود.
- **ثبت لاگ عملیات حساس (`AuditLog`):** تمام عملیات مدیریتی زیر باید در جدول `audit_logs` ثبت شوند (`adminId`, `action`, `entity`, `entityId`, `before`, `after`, `ip`, `createdAt`):
  - ویرایش گروهی قیمت و موجودی (`PATCH /admin/products/bulk-pricing`)
  - تغییر وضعیت سفارش یا بازگشت موجودی (`PATCH /admin/orders/:id`)
  - تغییر کلید نوسان بازار یا تنظیمات ارسال (`PATCH /settings`)
  - ایجاد/ویرایش/حذف محصول و آیتم‌های کاتالوگ

### ۲.۵. امنیت منطق کسب‌وکار در سفارش‌ها و پرداخت
- در `POST /orders` **هرگز** به قیمت، تخفیف یا هزینه ارسال ارسالی از فرانت‌اند اعتماد نشود؛ سرور باید قیمت هر کالا، تخفیف، موجودی (`stock >= qty`)، سقف ارسال رایگان (`freeShippingThreshold`) و هزینه ارسال را دوباره از دیتابیس محاسبه کند.
- اگر `site_settings.priceUpdateMode === true` بود، ثبت سفارش با خطای `409 PRICE_UPDATE_MODE_ACTIVE` متوقف شود.
- کسر موجودی انبار در زمان تایید پرداخت باید **داخل Transaction دیتابیس** و به‌صورت Idempotent انجام شود (تا فراخوانی تکراری Callback درگاه، دو بار موجودی را کم نکند).

---

## ۳. مدل‌های پیشنهادی دیتابیس

| جدول / موجودیت | فیلدهای کلیدی و محدودیت‌ها |
|---|---|
| `users` | `id`, `username` (unique nullable), `fullName`, `phone` (unique), `phoneVerified`, `passwordHash`, `role` (`customer` \| `admin`), `adminRole` (`super_admin` \| `operations_manager` \| `pricing_manager` \| `warehouse_operator` \| `custom`), `permissions` (jsonb string[]), `isWholesale` (bool default false), `workshopName` (nullable), `isActive` (bool default true), `createdAt` |
| `user_addresses` | `id`, `userId` (FK), `title`, `recipientName`, `phone`, `province`, `city`, `postalCode` (10 digits), `address`, `isDefault` |
| `manufacturers` | `id`, `name`, `slug` (unique) |
| `car_families` | `id`, `manufacturerId` (FK), `name`, `slug` (unique), `subtitle` |
| `cars` | `id`, `familyId` (FK), `name`, `slug` (unique), `engine`, `years` |
| `categories` | `id`, `name`, `slug` (unique), `iconName`, `description` |
| `brands` | `id`, `name`, `slug` (unique), `country`, `isOriginalCompany` (boolean) |
| `products` | `id`, `title`, `slug` (unique), `sku` (unique), `categoryId` (FK), `brandId` (FK), `price` (int), `discountPrice` (nullable int < `price`), `wholesalePrice` (nullable int < `price`), `stock` (int >= 0), `isBundle` (bool), `bundleItems` (jsonb string[]), `specifications` (jsonb `{label,value}[]`), `warranty`, `position`, `images` (jsonb string[]), `isFeatured`, `isActive`, `salesCount`, `createdAt`, `updatedAt` |
| `product_cars` | جدول رابط M2M: `productId` (FK), `carId` (FK) |
| `orders` | `id` (مثلاً `YDK-984210`), `userId` (FK), `customerSnapshot` (jsonb: `fullName, phone, province, city, address, postalCode, notes`), `shippingMethod`, `shippingMethodTitle`, `subtotal`, `discountTotal`, `couponCode` (nullable), `couponDiscount` (int default 0), `isWholesaleOrder` (bool default false), `shippingCost`, `payableAmount`, `status` (`pending_payment` \| `processing` \| `shipped` \| `delivered` \| `cancelled`), `paymentStatus` (`pending` \| `paid` \| `failed`), `paymentRefId`, `postalTrackingCode`, `adminNote`, `stockRestored` (bool), `paidAt`, `createdAt`, `updatedAt` |
| `order_items` | `id`, `orderId` (FK), `productId` (FK), `title`, `sku`, `brandName`, `warranty`, `image`, `unitPrice`, `finalUnitPrice`, `quantity`, `lineTotal` |
| `discounts` | `id`, `code` (unique uppercase), `title`, `type` (`percent` \| `fixed`), `value` (int), `minOrderAmount` (int default 0), `maxDiscountAmount` (nullable int), `usageLimit` (nullable int), `usedCount` (int default 0), `startsAt` (nullable), `expiresAt` (nullable), `isActive` (bool), `createdAt` |
| `reviews` | `id`, `productId` (FK), `productTitle`, `productSlug`, `userId` (nullable FK), `authorName`, `userCar` (nullable), `rating` (1..5), `comment`, `status` (`pending` \| `approved` \| `rejected`), `adminReply` (nullable), `createdAt`, `updatedAt` |
| `banners` | `id`, `badge`, `title`, `subtitle`, `ctaLabel`, `ctaHref`, `image` (nullable), `accentTone`, `sortOrder` (int), `isActive` (bool), `createdAt` |
| `posts` | `id`, `title`, `slug` (unique), `category`, `excerpt`, `content`, `coverImage`, `readTimeMinutes` (int), `isPublished` (bool), `publishedAt`, `createdAt`, `updatedAt` |
| `media_files` | `id`, `title`, `fileName`, `url`, `mimeType`, `size` (bytes), `width` (int), `height` (int), `folder` (`products` \| `banners` \| `blog` \| `general`), `alt`, `createdAt` |
| `site_settings` | رکورد تکی تنظیمات: `storeName`, `storeSubtitle`, `supportPhone`, `supportPhoneRaw`, `whatsappPhone`, `address`, `workingHours`, `topAnnouncementText`, `heroBannerTitle`, `heroBannerSubtitle`, `freeShippingThreshold`, `shippingMethods` (jsonb), `priceUpdateMode` (bool), `priceUpdateMessage`, `smsSettings` (jsonb: `enabled`, `providerLabel`, `senderNumber`, `templates`) |
| `audit_logs` | `id`, `actorId` (`adminId` FK), `actorName`, `action`, `entity`, `entityId`, `summary`, `details` (jsonb), `ip`, `createdAt` |

---

## ۴. قرارداد کامل API پنل مدیریت (`/admin/*`)

تمامی مسیرهای زیر باید توسط Middleware ادمین محافظت شوند (`401` بدون لاگین، `403` برای نقش غیر از `admin`).

### ۴.۱. داشبورد و مانیتورینگ

#### `GET /admin/dashboard`
خروجی مورد انتظار:
```json
{
  "kpis": {
    "totalRevenue": 7905000,
    "paidOrdersCount": 2,
    "pendingProcessingCount": 1,
    "urgentCourierCount": 1,
    "lowStockCount": 3,
    "outOfStockCount": 0,
    "totalProductsCount": 42,
    "activeProductsCount": 40,
    "pendingReviewsCount": 2,
    "priceUpdateMode": false
  },
  "urgentOrders": [
    {
      "id": "YDK-984210",
      "status": "processing",
      "shippingMethod": "courier",
      "shippingMethodTitle": "پیک موتوری / وانت فوری (ویژه شهر تهران)",
      "payableAmount": 4490000,
      "createdAt": "2026-02-10T18:42:00Z",
      "primaryCarName": "پژو ۲۰۶ تیپ ۵ و صندوقدار SD",
      "customer": { "fullName": "علی رضایی", "phone": "09123456789" },
      "items": [{ "title": "..." }]
    }
  ],
  "lowStockProducts": [
    {
      "id": "prod_x",
      "title": "...",
      "sku": "...",
      "stock": 2,
      "brand": { "id": "...", "name": "..." }
    }
  ],
  "salesByCarFamily": [
    {
      "id": "fam_206",
      "name": "پژو ۲۰۶ / ۲۰۷ / رانا",
      "salesCount": 1240,
      "sharePercent": 38
    }
  ]
}
```
- `totalRevenue` و `paidOrdersCount`: فقط سفارش‌های با `paymentStatus === "paid"` و `status !== "cancelled"`.
- `urgentOrders`: حداکثر ۱۰ سفارش اخیر با وضعیت `processing` یا `pending_payment`.
- `lowStockProducts`: حداکثر ۱۰ کالای دارای `stock <= 5` مرتب‌شده از کمترین موجودی.

---

### ۴.۲. مدیریت محصولات و میز ویرایش سریع قیمت

#### `GET /admin/products`
Query Params:
- `q`: جستجو در `title`، `sku`، نام برند و نام دسته
- `car`: شناسه یا اسلاگ خانواده خودرو یا مدل خودرو
- `category`: شناسه یا اسلاگ دسته‌بندی (پشتیبانی از مقادیر جداشده با ویرگول)
- `brand`: شناسه یا اسلاگ برند (پشتیبانی از مقادیر جداشده با ویرگول)
- `onlyBundles`: `"true"`
- `stockStatus`: `all` | `in_stock` (`> 5`) | `low` (`1..5`) | `out` (`<= 0`) | `critical` (`<= 5`)
- `isActive`: `all` | `true` | `false`
- `includeInactive`: پیش‌فرض در پنل `true`
- `sort`: `newest` | `bestselling` | `price_asc` | `price_desc` | `stock_asc`
- `page` (پیش‌فرض `1`) و `pageSize` (پیش‌فرض `25`، حداکثر مجاز تا `200` برای صفحه ویرایش سریع)

خروجی: `{ items, total, page, pageSize, totalPages }` (ساختار هر آیتم مطابق `GET /products` همراه با `effectivePrice`, `discountPercent`, `category`, `brand`, `compatibleCars`).

#### `POST /admin/products`
بدنه درخواست:
```json
{
  "title": "پک کامل جلوبندی پژو ۲۰۶ تیپ ۵",
  "sku": "YDK-206-PACK-99",
  "slug": "peugeot-206-pack-99",
  "categoryId": "cat_pack",
  "brandId": "brand_amirnia",
  "compatibleCarIds": ["car_206_t2", "car_206_t5"],
  "price": 4850000,
  "discountPrice": 4490000,
  "stock": 15,
  "isBundle": true,
  "bundleItems": ["۲ عدد طبق کامل", "۲ عدد سیبک فرمان"],
  "specifications": [{ "label": "ضمانت", "value": "۱۲ ماه" }],
  "warranty": "۱۲ ماه ضمانت کتبی تعویض",
  "position": "محور جلو - هر دو سمت",
  "images": ["/images/products/pack-206.jpg"],
  "isFeatured": false,
  "isActive": true
}
```
قوانین اعتبارسنجی سرور:
- یکتایی `sku` (`409 DUPLICATE_SKU`) و `slug` (`409 DUPLICATE_SLUG`).
- `price > 0`، `stock >= 0`، و اگر `discountPrice !== null` باشد باید `0 < discountPrice < price`.
- `compatibleCarIds` حداقل ۱ شناسه معتبر داشته باشد.

#### `PATCH /admin/products/:id`
ویرایش جزئی یا کامل فیلدهای محصول با همان قوانین اعتبارسنجی (در صورت نبود محصول: `404 PRODUCT_NOT_FOUND`).

#### `DELETE /admin/products/:id`
حذف محصول (یا Soft Delete در صورت وجود در سوابق سفارش‌های قدیمی). خروجی: `{ "deletedId": "..." }`.

#### `PATCH /admin/products/bulk-pricing`
ویرایش اتمیک و دسته‌جمعی برای میز قیمت‌گذاری سریع.
بدنه درخواست:
```json
{
  "items": [
    {
      "id": "prod_pack_206",
      "price": 5100000,
      "discountPrice": 4750000,
      "stock": 12,
      "isActive": true
    }
  ]
}
```
- کل آرایه باید **قبل از ذخیره اعتبارسنجی شود** و کل عملیات داخل **یک Transaction دیتابیس** انجام گردد (در صورت خطا در یک ردیف، هیچ ردیفی تغییر نکند).
- خروجی: `{ "updatedCount": 1, "items": [ ... ] }`.

---

### ۴.۳. مدیریت سفارش‌ها

#### `GET /admin/orders`
Query Params:
- `status`: `all` | `pending_payment` | `processing` | `shipped` | `delivered` | `cancelled`
- `shippingMethod`: `all` | `courier` | `tipax` | `post`
- `q`: جستجو در `id`، نام مشتری، موبایل مشتری یا `postalTrackingCode`
- `page` و `pageSize`

خروجی:
```json
{
  "items": [ ... ],
  "counts": {
    "all": 12,
    "pending_payment": 1,
    "processing": 3,
    "shipped": 4,
    "delivered": 3,
    "cancelled": 1
  },
  "total": 12,
  "page": 1,
  "pageSize": 20,
  "totalPages": 1
}
```

#### `PATCH /admin/orders/:id`
بدنه درخواست:
```json
{
  "status": "shipped",
  "postalTrackingCode": "29845100984120045120",
  "adminNote": "تحویل پست شد",
  "restoreStock": false
}
```
قوانین مهم:
- اگر `status === "cancelled"` و `restoreStock === true` و سفارش قبلاً پرداخت شده باشد (`paymentStatus === "paid"`) و `stockRestored === false` باشد، موجودی تک‌تک اقلام سفارش داخل Transaction به `products.stock` برگردانده شود و `stockRestored = true` ثبت گردد تا بازگشت موجودی دو بار اتفاق نیفتد.
- خروجی: شیء کامل سفارش بروزرسانی‌شده.

---

### ۴.۴. مدیریت کاتالوگ (خودروها، دسته‌بندی‌ها، برندها)

- **خودروها:**
  - `POST /admin/catalog/cars`: `{ familyId, name, slug, engine, years }`
  - `PATCH /admin/catalog/cars/:id`: ویرایش مشخصات یا انتقال بین خانواده‌ها
  - `DELETE /admin/catalog/cars/:id`: اگر محصولی در `compatibleCarIds` به این خودرو متصل باشد، با خطای `409 IN_USE` جلوگیری شود.
- **دسته‌بندی‌ها:**
  - `POST /admin/catalog/categories`: `{ name, slug, iconName, description }`
  - `PATCH /admin/catalog/categories/:id`
  - `DELETE /admin/catalog/categories/:id`: در صورت وجود محصول در این دسته، خطای `409 IN_USE`.
- **برندها:**
  - `POST /admin/catalog/brands`: `{ name, slug, country, isOriginalCompany }`
  - `PATCH /admin/catalog/brands/:id`
  - `DELETE /admin/catalog/brands/:id`: در صورت وجود محصول با این برند، خطای `409 IN_USE`.

---

### ۴.۵. مشتریان و تنظیمات

#### `GET /admin/customers`
Query Params: `q` (نام، نام کاربری، موبایل)، `role` (`all` | `customer` | `admin`).
خروجی:
```json
{
  "items": [
    {
      "id": "user_cust_1",
      "username": "ali",
      "fullName": "علی رضایی",
      "phone": "09123456789",
      "role": "customer",
      "province": "تهران",
      "city": "تهران",
      "address": "...",
      "addresses": [ ... ],
      "orderCount": 2,
      "totalSpent": 7905000,
      "lastOrderAt": "2026-02-10T18:42:00Z",
      "orders": [ ... ],
      "createdAt": "2026-01-15T09:30:00Z"
    }
  ],
  "total": 1
}
```
> فیلد `password` / `passwordHash` تحت هیچ شرایطی نباید در خروجی وجود داشته باشد.

#### `GET /settings` و `PATCH /settings`
- `GET /settings`: عمومی (برای نمایش نوار نوسان بازار، روش‌های ارسال و اطلاعات تماس در سایت).
- `PATCH /settings`: **فقط ادمین با دسترسی `settings:manage` (`403` برای مشتری یا ادمین بدون این دسترسی)** برای تغییر تنظیمات فروشگاه، هزینه ارسال و فعال/غیرفعال کردن `priceUpdateMode`.

---

### ۴.۶. مدیریت مدیران و سطوح دسترسی (RBAC — نیازمند `admins:manage`)

تمام Endpointهای پنل مدیریت علاوه بر بررسی `role === "admin"` و فعال بودن حساب (`isActive !== false`، در غیر این صورت `403 ACCOUNT_DISABLED`) باید دسترسی دقیق مربوطه را در `permissions` چک کنند (`super_admin` همیشه تمام دسترسی‌ها را دارد):

- **فهرست کلیدهای `permissions` (۱۵ کلید):**
  - `dashboard:view`: مشاهده پیشخوان (`/admin/dashboard`)
  - `pricing:manage`: میز ویرایش سریع قیمت و موجودی (`PATCH /admin/products/bulk-pricing`)
  - `products:manage`: افزودن/ویرایش/حذف محصولات (`POST/PATCH/DELETE /admin/products*`) *(برای `GET /admin/products` داشتن `products:manage` یا `pricing:manage` کافی است)*
  - `media:manage`: کتابخانه رسانه، آپلود و مدیریت تصاویر (`/admin/media*`) *(برای `GET` و `POST /admin/media` داشتن `media:manage` یا `products:manage` یا `banners:manage` یا `blog:manage` مجاز است)*
  - `orders:manage`: مشاهده و مدیریت سفارش‌ها (`/admin/orders*`)
  - `catalog:manage`: مدیریت خودروها، دسته‌بندی‌ها و برندها (`/admin/catalog/*`)
  - `discounts:manage`: مدیریت کدهای تخفیف و کمپین تخفیف گروهی (`/admin/discounts*`)
  - `reviews:manage`: تایید/رد و پاسخ به نظرات مشتریان (`/admin/reviews*`)
  - `banners:manage`: مدیریت بنرهای اسلایدر صفحه اصلی (`/admin/banners*`)
  - `blog:manage`: مدیریت مقاله‌های فنی و راهنمای خرید (`/admin/blog*`)
  - `customers:view`: مشاهده مشتریان و وضعیت همکار B2B (`/admin/customers*`)
  - `reports:view`: مشاهده گزارش‌های فروش و مالی (`/admin/reports`)
  - `audit:view`: مشاهده گزارش وقایع و تغییرات مدیران (`/admin/audit-logs`)
  - `settings:manage`: تغییر تنظیمات، کلید نوسان بازار و قالب‌های پیامک (`PATCH /settings`)
  - `admins:manage`: مدیریت مدیران و تعیین سطوح دسترسی (`/admin/admins*`)

- **نقش‌های پیش‌فرض (`adminRole`):** `super_admin` | `operations_manager` | `pricing_manager` | `warehouse_operator` | `custom`.

#### `GET /admin/admins`
Query Params: `q` (نام، نام کاربری، موبایل)، `adminRole` (`all` یا کلید نقش).
خروجی: `{ items, total, summary: { total, active, superAdmins } }`.

#### `POST /admin/admins`
بدنه: `{ fullName, username, phone, password, adminRole, permissions, isActive }`.

#### `PATCH /admin/admins/:id` و `DELETE /admin/admins/:id`
قوانین امنیتی اجباری سمت سرور:
1. مدیر نمی‌تواند حساب فعال خودش را غیرفعال (`400 CANNOT_DISABLE_SELF`) یا حذف (`400 CANNOT_DELETE_SELF`) کند و نمی‌تواند دسترسی `admins:manage` را از خودش بگیرد (`400 CANNOT_REVOKE_OWN_ADMIN_ACCESS`).
2. اگر تغییر نقش، غیرفعال‌سازی یا حذف باعث شود هیچ `super_admin` فعالی در سیستم باقی نماند، عملیات با خطای `409 LAST_SUPER_ADMIN` رد شود.
3. هنگام ورود (`POST /auth/login` و `POST /auth/otp/verify`) و در Middleware احراز هویت، اگر `isActive === false` بود خطای `403 ACCOUNT_DISABLED` برگردانده شود.

---

### ۴.۷. مدیریت تخفیف‌ها و کمپین گروهی (نیازمند `discounts:manage`)
- `GET /admin/discounts`، `POST /admin/discounts`، `PATCH /admin/discounts/:id`، `DELETE /admin/discounts/:id`: مدیریت کدهای تخفیف (`percent` یا `fixed`) با حداقل مبلغ سبد، سقف مبلغ تخفیف، سقف تعداد مصرف و بازه تاریخ شروع/انقضا.
- `POST /admin/discounts/campaign`: بدنه `{ scope: "category" | "brand", targetId, percentOff (0..70) }`. اگر `percentOff === 0` باشد تخفیف تمام کالاهای هدف پاک می‌شود (`discountPrice: null`) و در غیر این صورت برای کالاهای هدف `discountPrice` رندشده محاسبه می‌شود.
- **بخش عمومی تسویه‌حساب:** `POST /discounts/validate` (`{ code, subtotal }`) برای پیش‌نمایش و `POST /orders` (`couponCode`) برای اعمال قطعی و افزایش اتمیک `usedCount` استفاده می‌شوند.

### ۴.۸. مدیریت نظرات مشتریان (نیازمند `reviews:manage`)
- `GET /admin/reviews` (فیلتر `status`: `all | pending | approved | rejected` و `q`)، `PATCH /admin/reviews/:id` (`status`, `adminReply`)، `DELETE /admin/reviews/:id`.
- `GET /products/:slug/reviews` فقط نظرات `approved` را برمی‌گرداند و `POST /products/:slug/reviews` نظر جدید را با `status: "pending"` ثبت می‌کند.

### ۴.۹. بنرهای اسلایدر صفحه اصلی و بلاگ فنی (نیازمند `banners:manage` و `blog:manage`)
- بنرها: `GET /admin/banners`, `POST /admin/banners`, `PATCH /admin/banners/:id`, `DELETE /admin/banners/:id` و خروجی عمومی `GET /catalog/banners` (فقط بنرهای `isActive === true` به ترتیب `sortOrder`).
- بلاگ فنی: `GET /admin/blog`, `POST /admin/blog`, `PATCH /admin/blog/:id`, `DELETE /admin/blog/:id` و خروجی عمومی `GET /blog` و `GET /blog/:slug` (فقط مقاله‌های با `isPublished === true`).

### ۴.۱۰. فروش همکار (B2B)، گزارش‌های مالی و لاگ وقایع
- **نرخ همکار (مکانیک‌ها و جلوبندی‌سازها):** فیلد `wholesalePrice` در `products` و `PATCH /admin/products/bulk-pricing` ذخیره می‌شود. تغییر وضعیت مشتری از `PATCH /admin/customers/:id/wholesale` (`{ isWholesale, workshopName }`, نیازمند `customers:view`) انجام می‌شود. زمانی که کاربر همکار لاگین کرده باشد، APIهای `GET /products`، `GET /products/:slug` و `POST /orders` در صورت وجود `wholesalePrice` معتبر، به‌صورت خودکار آن را ملاک قیمت و `isWholesaleApplied` / `isWholesaleOrder` قرار می‌دهند.
- **گزارش فروش (`GET /admin/reports?days=30`، نیازمند `reports:view`):** خروجی `{ summary, dailySeries, topProducts, discountStats, rangeDays }` بر اساس سفارش‌های پرداخت‌شده و لغونشده در بازه انتخابی.
- **لاگ عملیات مدیران (`GET /admin/audit-logs`، نیازمند `audit:view`):** فیلترهای `q`, `entity`, `actorId` و ثبت خودکار تمام تغییرات محصولات، قیمت‌ها، سفارش‌ها، تخفیف‌ها، نظرات، بنرها، مقاله‌ها، مدیران و تنظیمات.

### ۴.۱۱. قالب‌های پیامک خودکار (`smsSettings` در `PATCH /settings`)
- فیلد `smsSettings` شامل `{ enabled, providerLabel, senderNumber, templates }` است که قالب‌های `otp`، `orderPaid`، `orderShipped`، `orderCancelled` و `welcomeWholesale` را با متغیرهایی نظیر `{name}`، `{orderId}`، `{trackingCode}` و `{code}` نگهداری می‌کند تا هنگام ارسال پیامک توسط سرویس پیامکی بک‌اند جایگزینی شوند.

### ۴.۱۲. کتابخانه رسانه و آپلود تصویر (`/admin/media*`)
- **`POST /admin/media` (در بک‌اند واقعی با `multipart/form-data`):**
  - فرانت‌اند در حالت `NEXT_PUBLIC_USE_MOCK=false` درخواست را به‌صورت `FormData` شامل فیلدهای `file`، `title`، `alt` و `folder` ارسال می‌کند (در هدر درخواست `Content-Type` نباید ثابت روی JSON تنظیم شود).
  - بک‌اند باید پیش از ذخیره، نوع واقعی فایل (Magic Bytes نه صرفاً پسوند) را برای `image/jpeg`, `image/png`, `image/webp` و `image/svg+xml` (در صورت نیاز با Sanitize کردن SVG برای جلوگیری از XSS) و سقف حجم ۵ مگابایت بررسی کند.
  - تصویر را در Object Storage (مانند آروان‌کلاد / S3 / MinIO) ذخیره و آدرس عمومی کامل (`url`) را در جدول `media_files` ثبت و برگرداند.
- **`DELETE /admin/media/:id`:** پیش از حذف فایل از استوریج، بررسی شود `url` آن در `products.images`، `banners.image` یا `posts.coverImage` استفاده نشده باشد (در صورت استفاده: خطای `409 MEDIA_IN_USE`).

---

## ۵. چک‌لیست تست مشترک پیش از تحویل نهایی

1. قرار دادن `NEXT_PUBLIC_USE_MOCK=false` و `NEXT_PUBLIC_API_URL` در فرانت‌اند و بررسی نبودن هیچ دکمه یا حساب آزمایشی در UI.
2. تست ورود با کاربر `customer` و ارسال درخواست مستقیم (با مرورگر یا `curl`) به `/admin/dashboard` و `PATCH /settings` ← دریافت قطعی `403 FORBIDDEN`.
3. ثبت سفارش توسط مشتری با دستکاری قیمت در درخواست شبکه ← تایید محاسبه قیمت واقعی سمت سرور.
4. فعال کردن کلید نوسان بازار (`priceUpdateMode: true`) از پنل ← نمایش بنر در فروشگاه و رد شدن `POST /orders` با کد `409 PRICE_UPDATE_MODE_ACTIVE`.
5. ارسال یک ردیف نامعتبر در `PATCH /admin/products/bulk-pricing` همراه با چند ردیف سالم ← تایید Rollback کامل و تغییر نکردن هیچ قیمتی در دیتابیس.
6. لغو یک سفارش پرداخت‌شده با `restoreStock: true` و تکرار دوباره درخواست ← موجودی انبار باید دقیقاً یک‌بار برگردد.
7. تلاش برای حذف برند/دسته/خودرویی که محصول فعال دارد ← دریافت `409 IN_USE`.
8. اعمال کد تخفیف معتبر در `POST /orders` ← کسر دقیق تخفیف سمت سرور، افزایش `usedCount` و رد شدن در صورت اتمام سقف مصرف یا انقضا.
9. ثبت نظر جدید در صفحه محصول ← ذخیره با وضعیت `pending` (عدم نمایش عمومی تا زمان تایید از `/admin/reviews`).
10. ورود با حساب همکار B2B (`isWholesale: true`) ← اعمال خودکار `wholesalePrice` در فروشگاه و ثبت `isWholesaleOrder: true` در سفارش.
11. ثبت هر تغییر مدیریتی (قیمت، سفارش، کد تخفیف، تنظیمات) ← ثبت رکورد متناظر در `/admin/audit-logs`.
12. آپلود تصویر در `/admin/media`، اتصال به گالری یک محصول در `/admin/products` و تلاش برای حذف همان تصویر از کتابخانه رسانه ← دریافت `409 MEDIA_IN_USE` تا زمان جایگزینی تصویر.
