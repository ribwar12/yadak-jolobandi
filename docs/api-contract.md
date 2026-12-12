# سند قرارداد وب‌سرویس (REST API Contract) — فروشگاه یدک‌جلوبندی

تمامی سرویس‌های فرانت‌اند (`src/services/*.service.js`) از طریق `apiClient` درخواست‌های استاندارد REST ارسال می‌کنند.
برای اتصال به بک‌اند واقعی کافی است در فایل `.env.local`:
```env
NEXT_PUBLIC_USE_MOCK=false
NEXT_PUBLIC_API_URL=https://api.yourdomain.ir/v1
```

---

## ۱. استانداردهای عمومی قرارداد داده

* **احراز هویت:** ارسال هدر `Authorization: Bearer <token>` در صورت لاگین بودن کاربر.
* **فرمت مبالغ:** عدد صحیح به **تومان** (`integer`).
* **فرمت تاریخ‌ها:** رشته استاندارد `ISO 8601` (مانند `"2026-02-10T18:42:00Z"`).
* **ساختار خطاها (HTTP 4xx / 5xx):**
  ```json
  {
    "code": "INSUFFICIENT_STOCK",
    "message": "موجودی انبار برای این قطعه کافی نیست",
    "details": null
  }
  ```

---

## ۲. فهرست Endpointهای بخش فروشگاه (Storefront)

### ۲.۱. کاتالوگ پایه (`Catalog`)

| متد | مسیر | توضیح | خروجی |
| :--- | :--- | :--- | :--- |
| `GET` | `/catalog/cars` | دریافت سازندگان، خانواده‌های خودرو و مدل‌ها به همراه تعداد قطعات سازگار (`productCount`) | `{ manufacturers, families, cars }` |
| `GET` | `/catalog/categories` | دریافت دسته‌بندی‌های قطعات تعلیق و جلوبندی به همراه `productCount` | `Array<Category>` |
| `GET` | `/catalog/brands` | دریافت برندهای تولیدکننده به همراه `productCount` | `Array<Brand>` |
| `GET` | `/catalog/provinces` | دریافت لیست ۳۱ استان ایران و شهرهای اصلی هر استان | `Array<{ id, name, cities: string[] }>` |
| `GET` | `/catalog/banners` | دریافت بنرهای فعال اسلایدر صفحه اصلی مرتب‌شده بر اساس `sortOrder` | `{ items }` |

---

### ۲.۲. محصولات (`Products`)

#### `GET /products`
پارامترهای Query:
* `q` (اختیاری): عبارت جستجو در عنوان، کد فنی (`sku`)، برند یا دسته‌بندی
* `car` (اختیاری): شناسه یا اسلاگ خودرو (`car_206_t5`) یا خانواده خودرو (`fam_206`)
* `category` (اختیاری): شناسه یا اسلاگ دسته‌بندی (پشتیبانی از چند مقدار جداشده با ویرگول)
* `brand` (اختیاری): شناسه یا اسلاگ برند (پشتیبانی از چند مقدار جداشده با ویرگول)
* `inStock` (اختیاری): `"true"` برای نمایش فقط کالاهای موجود (`stock > 0`)
* `onlyBundles` (اختیاری): `"true"` برای نمایش فقط پک‌های کامل جلوبندی (`isBundle === true`)
* `featured` (اختیاری): `"true"` برای نمایش کالاهای منتخب
* `position` (اختیاری): فیلتر موقعیت نصب روی خودرو
* `minPrice` / `maxPrice` (اختیاری): محدوده قیمت مؤثر به تومان
* `sort` (اختیاری): `bestselling` | `newest` | `price_asc` | `price_desc` | `discount`
* `page` (پیش‌فرض `1`) و `pageSize` (پیش‌فرض `12`)

نمونه پاسخ:
```json
{
  "items": [
    {
      "id": "prod_1",
      "title": "پک کامل جلوبندی پژو ۲۰۶ تیپ ۲ و ۵ شرکتی (۱۰ تکه صادراتی امیرنیا)",
      "slug": "peugeot-206-full-suspension-pack-amirnia",
      "sku": "IR-206-SUSP-01",
      "price": 4850000,
      "discountPrice": 4490000,
      "effectivePrice": 4490000,
      "discountPercent": 7,
      "stock": 28,
      "isBundle": true,
      "bundleItems": ["..."],
      "warranty": "۱۲ ماه ضمانت کتبی تعویض بی‌قیدوشرط",
      "position": "محور جلو - هر دو سمت (راننده و شاگرد)",
      "images": ["/images/products/suspension-pack.svg"],
      "category": { "id": "cat_pack", "name": "پک کامل جلوبندی", "slug": "full-suspension-packs" },
      "brand": { "id": "brand_amirnia", "name": "امیرنیا (Amirnia)", "slug": "amirnia", "isOriginalCompany": true },
      "compatibleCars": [{ "id": "car_206_t2", "name": "پژو ۲۰۶ تیپ ۲ و ۳" }]
    }
  ],
  "total": 24,
  "page": 1,
  "pageSize": 12,
  "totalPages": 2
}
```

#### `GET /products/:slug`
دریافت جزئیات کامل یک محصول به همراه جدول ماتریس سازگاری و محصولات مشابه (در صورت لاگین بودن کاربر همکار با `isWholesale === true`، نرخ همکار `wholesalePrice` در `effectivePrice` اعمال و `isWholesaleApplied: true` بازگردانده می‌شود):
* پاسخ: `{ product, compatibilityMatrix, relatedProducts }`
* کد خطا در صورت نبود کالا: `404 PRODUCT_NOT_FOUND`

#### `GET /products/:slug/reviews` و `POST /products/:slug/reviews`
* `GET`: دریافت نظرات تاییدشده (`status === "approved"`) و میانگین امتیاز (`averageRating`, `total`) یک محصول.
* `POST`: ثبت نظر جدید (`{ rating, authorName, comment, userCar? }`) که به‌صورت پیش‌فرض با وضعیت `pending` ذخیره می‌شود تا پس از تایید مدیر نمایش داده شود.

#### `GET /blog` و `GET /blog/:slug`
* دریافت فهرست مقاله‌های فنی و راهنمای خرید منتشرشده (`isPublished === true`) با فیلتر اختیاری `q` و `category` و دریافت متن کامل مقاله بر اساس `slug` (خطای `404 POST_NOT_FOUND` در صورت نبود مقاله).

#### `POST /discounts/validate`
* بدنه: `{ code, subtotal }`
* اعتبارسنجی کد تخفیف (فعال بودن، تاریخ شروع/انقضا، حداقل مبلغ سبد و سقف تعداد مصرف) و بازگرداندن `{ valid, code, type, value, discountAmount, finalSubtotal, discountId, title }`.

---

### ۲.۳. احراز هویت و حساب کاربری (`Auth & Profile`)

| متد | مسیر | بدنه درخواست | پاسخ |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/otp/request` | `{ "phone": "09123456789" }` | `{ "phone": "09123456789", "expiresIn": 120, "message": "..." }` |
| `POST` | `/auth/otp/verify` | `{ "phone": "09123456789", "code": "12345" }` | `{ "token": "...", "user": { "id", "fullName", "phone", "role", "province", "city", "address", "postalCode" } }` |
| `GET` | `/me` | — (نیازمند توکن) | شیء کامل `user` |
| `PATCH` | `/me` | `{ "fullName", "province", "city", "address", "postalCode" }` | شیء بروزرسانی‌شده `user` |

---

### ۲.۴. سفارشات و درگاه پرداخت (`Orders & Payment`)

#### `POST /orders` (نیازمند توکن)
* بررسی می‌کند که `settings.priceUpdateMode` فعال نباشد (در صورت فعال بودن: خطای `409 PRICE_UPDATE_MODE_ACTIVE`).
* قیمت، نرخ همکار (`user.isWholesale`)، کد تخفیف اختیاری (`couponCode`) و موجودی تک‌تک اقلام را سمت سرور مجدداً محاسبه و اعتبارسنجی می‌کند (`couponDiscount`, `isWholesaleOrder`).
* در صورت فعال بودن `saveAddressToProfile`، آدرس مشتری را در پروفایل او ذخیره می‌کند.
* پاسخ:
  ```json
  {
    "order": { "id": "YDK-984210", "status": "pending_payment", "payableAmount": 4490000, "..." : "..." },
    "paymentUrl": "/payment/mock-gateway?orderId=YDK-984210"
  }
  ```

#### `POST /payments/mock/callback` (نیازمند توکن)
* بدنه: `{ "orderId": "YDK-984210", "success": true }`
* در صورت موفقیت، وضعیت سفارش را به `processing` و `paymentStatus: "paid"` تغییر داده و موجودی انبار را کسر می‌کند.

#### `GET /me/orders` (نیازمند توکن)
* دریافت لیست تمام سفارش‌های کاربر جاری به ترتیب جدیدترین.

#### `GET /orders/:id` (نیازمند توکن)
* دریافت جزئیات کامل سفارش (فقط برای صاحب سفارش یا نقش `admin` مجاز است).

---

### ۲.۵. تنظیمات سراسری سایت (`Settings`)

* `GET /settings`: دریافت تنظیمات عمومی فروشگاه، روش‌های ارسال، سقف ارسال رایگان، وضعیت نوسان بازار (`priceUpdateMode`) و قالب‌های پیامک خودکار (`smsSettings`).
* `PATCH /settings`: بروزرسانی تنظیمات فروشگاه و قالب‌های پیامکی (نیازمند توکن با نقش `admin` و دسترسی `settings:manage`).

---

## ۳. فهرست Endpointهای پنل مدیریت (Admin API)

تمامی مسیرهای زیر نیازمند ارسال هدر `Authorization: Bearer <token>` برای کاربر دارای نقش `admin` هستند (در غیر این صورت خطای `401` یا `403` بازگردانده می‌شود).

| متد | مسیر | توضیح | خروجی |
| :--- | :--- | :--- | :--- |
| `GET` | `/admin/dashboard` | شاخص‌های کلیدی فروش و انبار، سفارش‌های در صف ارسال، کسری انبار و سهم فروش خانواده خودروها | `{ kpis, urgentOrders, lowStockProducts, salesByCarFamily }` |
| `GET` | `/admin/products` | فهرست کامل محصولات (شامل غیرفعال‌ها) با فیلترهای `q`, `car`, `category`, `brand`, `onlyBundles`, `stockStatus`, `isActive`, `sort`, `page`, `pageSize` | `{ items, total, page, pageSize, totalPages }` |
| `POST` | `/admin/products` | ایجاد قطعه یا پک جلوبندی جدید (اعتبارسنجی یکتایی `sku` و `slug`) | شیء محصول غنی‌شده |
| `PATCH` | `/admin/products/bulk-pricing` | بروزرسانی اتمیک و دسته‌جمعی قیمت خرده‌فروشی، تخفیف، قیمت همکار (`wholesalePrice`)، موجودی و وضعیت فعال بودن (`{ items: [{ id, price, discountPrice, wholesalePrice, stock, isActive }] }`) | `{ updatedCount, items }` |
| `PATCH` | `/admin/products/:id` | ویرایش کامل مشخصات یک قطعه یا پک | شیء محصول بروزرسانی‌شده |
| `DELETE` | `/admin/products/:id` | حذف قطعه از کاتالوگ | `{ deletedId }` |
| `GET` | `/admin/orders` | فهرست تمام سفارش‌ها با فیلتر `status`, `shippingMethod`, `q`, `page`, `pageSize` | `{ items, counts, total, page, pageSize, totalPages }` |
| `PATCH` | `/admin/orders/:id` | تغییر وضعیت سفارش، ثبت کد رهگیری پستی، یادداشت مدیر و بازگشت اختیاری موجودی انبار (`restoreStock`) | شیء سفارش بروزرسانی‌شده |
| `POST / PATCH / DELETE` | `/admin/catalog/cars` (`/:id`) | افزودن، ویرایش و حذف مدل‌های خودرو با همگام‌سازی خودکار خانواده خودرو (خطای `409 IN_USE` در صورت وجود محصول متصل) | شیء خودرو یا `{ deletedId }` |
| `POST / PATCH / DELETE` | `/admin/catalog/categories` (`/:id`) | مدیریت دسته‌بندی قطعات | شیء دسته‌بندی یا `{ deletedId }` |
| `POST / PATCH / DELETE` | `/admin/catalog/brands` (`/:id`) | مدیریت برندهای تولیدکننده | شیء برند یا `{ deletedId }` |
| `GET` | `/admin/customers` | فهرست کاربران و مشتریان همراه با وضعیت همکار (`isWholesale`, `workshopName`)، تعداد سفارش و مجموع خرید | `{ items, total }` |
| `PATCH` | `/admin/customers/:id/wholesale` | فعال/غیرفعال‌سازی وضعیت همکار B2B و ثبت نام تعمیرگاه برای مشتری | شیء مشتری بروزرسانی‌شده |
| `GET / POST` | `/admin/discounts` | دریافت لیست کدهای تخفیف با فیلتر و ایجاد کد تخفیف جدید (نیازمند `discounts:manage`) | `{ items, total }` / شیء کد تخفیف |
| `PATCH / DELETE` | `/admin/discounts/:id` | ویرایش یا حذف کد تخفیف | شیء کد تخفیف / `{ deletedId }` |
| `POST` | `/admin/discounts/campaign` | اعمال یا لغو کمپین تخفیف گروهی روی دسته‌بندی یا برند منتخب (`percentOff`) | `{ updatedCount }` |
| `GET` | `/admin/reviews` | فهرست نظرات مشتریان با فیلتر `status` و شمارنده `pending` (نیازمند `reviews:manage`) | `{ items, total, counts }` |
| `PATCH / DELETE` | `/admin/reviews/:id` | تایید/رد نظر، ثبت پاسخ رسمی مدیر (`adminReply`) یا حذف نظر | شیء نظر / `{ deletedId }` |
| `GET / POST` | `/admin/banners` | لیست و ایجاد بنرهای اسلایدر صفحه اصلی (نیازمند `banners:manage`) | `{ items, total }` / شیء بنر |
| `PATCH / DELETE` | `/admin/banners/:id` | ویرایش، مرتب‌سازی، فعال‌سازی یا حذف بنر | شیء بنر / `{ deletedId }` |
| `GET / POST` | `/admin/blog` | لیست و ایجاد مقاله‌های فنی و سئو (نیازمند `blog:manage`) | `{ items, total }` / شیء مقاله |
| `PATCH / DELETE` | `/admin/blog/:id` | ویرایش، انتشار یا حذف مقاله | شیء مقاله / `{ deletedId }` |
| `GET` | `/admin/reports` | گزارش فروش و مالی، درآمد روزانه، پرفروش‌ترین کالاها و آمار کدهای تخفیف با فیلتر `days` (نیازمند `reports:view`) | `{ summary, dailySeries, topProducts, discountStats, rangeDays }` |
| `GET` | `/admin/audit-logs` | گزارش وقایع و تغییرات مدیران با فیلتر `q`, `entity`, `actorId` (نیازمند `audit:view`) | `{ items, total, actors }` |
| `GET` | `/admin/media` | فهرست فایل‌های کتابخانه رسانه با فیلتر `folder` (`all`, `products`, `banners`, `blog`, `general`) و `q` | `{ items, total, totalSizeBytes, folderCounts }` |
| `POST` | `/admin/media` | آپلود تصویر جدید (`multipart/form-data` شامل `file`, `title`, `alt`, `folder` در نسخه واقعی) | شیء فایل رسانه با `url` نهایی |
| `PATCH / DELETE` | `/admin/media/:id` | ویرایش عنوان/Alt/پوشه یا حذف تصویر از کتابخانه و فضای ذخیره‌سازی (خطای `409 MEDIA_IN_USE` در صورت استفاده فعال) | شیء رسانه / `{ deletedId }` |
| `GET` | `/admin/admins` | فهرست حساب‌های مدیریتی همراه با `adminRole`، `permissions` و آمار خلاصه (نیازمند `admins:manage`) | `{ items, total, summary }` |
| `POST` | `/admin/admins` | ایجاد مدیر جدید با نقش و آرایه سطوح دسترسی (نیازمند `admins:manage`) | شیء مدیر بدون رمز عبور |
| `PATCH` | `/admin/admins/:id` | ویرایش مشخصات، رمز عبور، نقش، دسترسی‌ها و وضعیت `isActive` مدیر (محافظت در برابر قفل کردن خود یا آخرین مدیر ارشد) | شیء مدیر بروزرسانی‌شده |
| `DELETE` | `/admin/admins/:id` | حذف حساب مدیر (ممنوعیت حذف خود یا آخرین مدیر ارشد با `409 LAST_SUPER_ADMIN`) | `{ deletedId }` |
