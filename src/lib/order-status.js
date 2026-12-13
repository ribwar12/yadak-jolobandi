export const ORDER_STATUS_META = {
  pending_payment: {
    label: "در انتظار پرداخت",
    shortLabel: "در انتظار پرداخت",
    liveText: "در صف انتظار تایید پرداخت",
    badgeClass: "border-transparent bg-amber-50 text-amber-800",
    dotClass: "bg-amber-500",
    barClass: "bg-amber-500",
    stepIndex: 0,
    isActive: true,
    nextStatus: "processing",
    nextActionLabel: "تایید پرداخت و ارسال به انبار",
  },
  processing: {
    label: "در حال آماده‌سازی و بسته‌بندی",
    shortLabel: "آماده‌سازی انبار",
    liveText: "در انبار مرکزی — در حال آماده‌سازی و بسته‌بندی",
    badgeClass: "border-transparent bg-sky-50 text-sky-800",
    dotClass: "bg-sky-500",
    barClass: "bg-sky-500",
    stepIndex: 2,
    isActive: true,
    nextStatus: "shipped",
    nextActionLabel: "ثبت ارسال مرسوله",
  },
  shipped: {
    label: "تحویل به پست / باربری شد",
    shortLabel: "ارسال‌شده",
    liveText: "خارج‌شده از انبار — در مسیر ارسال به مشتری",
    badgeClass: "border-transparent bg-indigo-50 text-indigo-800",
    dotClass: "bg-indigo-500",
    barClass: "bg-indigo-500",
    stepIndex: 3,
    isActive: true,
    nextStatus: "delivered",
    nextActionLabel: "ثبت تحویل به مشتری",
  },
  delivered: {
    label: "تحویل مشتری شد",
    shortLabel: "تحویل مشتری",
    liveText: "تحویل نهایی به خریدار انجام شد",
    badgeClass: "border-transparent bg-emerald-50 text-emerald-800",
    dotClass: "bg-emerald-500",
    barClass: "bg-emerald-500",
    stepIndex: 4,
    isActive: false,
    nextStatus: null,
    nextActionLabel: null,
  },
  cancelled: {
    label: "لغو شده / پرداخت ناموفق",
    shortLabel: "لغوشده",
    liveText: "سفارش لغو و پردازش متوقف شد",
    badgeClass: "border-transparent bg-red-50 text-red-700",
    dotClass: "bg-red-500",
    barClass: "bg-red-500",
    stepIndex: -1,
    isActive: false,
    nextStatus: null,
    nextActionLabel: null,
  },
};

export const ORDER_TIMELINE_STEPS = [
  { key: "created", title: "ثبت سفارش" },
  { key: "paid", title: "تایید پرداخت" },
  { key: "processing", title: "آماده‌سازی انبار" },
  { key: "shipped", title: "ارسال مرسوله" },
  { key: "delivered", title: "تحویل نهایی" },
];

export const QUICK_STATUS_EVENTS = {
  pending_payment: [
    "در انتظار تکمیل تراکنش بانکی توسط خریدار",
    "تماس برای پیگیری پرداخت سفارش گرفته شد",
  ],
  processing: [
    "قطعات از قفسه انبار برداشت شد",
    "کنترل فنی و تطابق کد قطعه انجام شد",
    "بسته‌بندی تکمیل و آماده تحویل به پیک/پست است",
  ],
  shipped: [
    "مرسوله تحویل پیک / شرکت حمل‌ونقل شد",
    "پیک در مسیر آدرس مشتری است",
    "مرسوله به مرکز توزیع مقصد رسید",
  ],
  delivered: ["مرسوله سالم تحویل خریدار شد"],
  cancelled: ["سفارش بنا به درخواست مشتری لغو شد"],
};

export function getOrderActiveStepIndex(order) {
  if (!order) return 0;
  if (order.status === "cancelled" || order.paymentStatus === "failed") {
    return -1;
  }
  const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending_payment;
  return order.paymentStatus === "paid" && meta.stepIndex < 1 ? 1 : meta.stepIndex;
}

export function getOrderStatusHistory(order) {
  if (!order) return [];

  if (Array.isArray(order.statusHistory) && order.statusHistory.length > 0) {
    return [...order.statusHistory].sort(
      (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()
    );
  }

  const events = [];
  if (order.createdAt) {
    events.push({
      id: `evt_created_${order.id}`,
      status: "pending_payment",
      stepKey: "created",
      title: "ثبت سفارش",
      note: "سفارش در سامانه ثبت شد.",
      actor: "سیستم",
      at: order.createdAt,
    });
  }

  if (order.paymentStatus === "paid") {
    events.push({
      id: `evt_paid_${order.id}`,
      status: "processing",
      stepKey: "paid",
      title: "تایید پرداخت آنلاین",
      note: order.paymentRefId
        ? `تراکنش با کد مرجع ${order.paymentRefId} تایید شد.`
        : "پرداخت سفارش با موفقیت تایید شد.",
      actor: "درگاه بانکی",
      at: order.paidAt || order.createdAt,
    });
  }

  const statusMeta = ORDER_STATUS_META[order.status];
  if (order.status && order.status !== "pending_payment" && statusMeta) {
    events.push({
      id: `evt_status_${order.id}_${order.status}`,
      status: order.status,
      stepKey: order.status,
      title: statusMeta.label,
      note: statusMeta.liveText,
      actor: "تیم پشتیبانی و انبار",
      at: order.updatedAt || order.paidAt || order.createdAt,
    });
  }

  return events.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
}

export function getLatestOrderEvent(order) {
  const history = getOrderStatusHistory(order);
  return history.length > 0 ? history[history.length - 1] : null;
}

export function formatPersianDate(isoDate, includeTime = true) {
  if (!isoDate) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function formatPersianTime(isoDate) {
  if (!isoDate) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function formatRelativeTimePersian(isoDate) {
  if (!isoDate) return "—";
  const ts = new Date(isoDate).getTime();
  if (!Number.isFinite(ts)) return formatPersianDate(isoDate);

  const diffMs = Date.now() - ts;
  if (diffMs < 0) return formatPersianDate(isoDate);

  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) return "هم‌اکنون";
  if (diffMinutes < 60) return `${diffMinutes.toLocaleString("fa-IR")} دقیقه پیش`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours.toLocaleString("fa-IR")} ساعت پیش`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays <= 7) return `${diffDays.toLocaleString("fa-IR")} روز پیش`;

  return formatPersianDate(isoDate);
}
