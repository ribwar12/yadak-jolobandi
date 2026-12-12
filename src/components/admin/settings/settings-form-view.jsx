"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import {
  AlertTriangle,
  Check,
  Loader2,
  MessageSquare,
  RotateCcw,
  Settings,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSiteSettings, useUpdateSiteSettings } from "@/hooks/queries/use-settings";
import { resetMockDb } from "@/mocks/storage";
import { adminSettingsSchema } from "@/schemas/admin.schema";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";

const DEFAULT_SMS_SETTINGS = {
  enabled: true,
  providerName: "کاوه‌نگار (Kavenegar)",
  senderNumber: "10008663",
  adminAlertPhone: "09120000000",
  templates: {
    orderCreated:
      "مشتری گرامی {{customerName}}، سفارش شما به کد {{orderId}} به مبلغ {{amount}} در یدک‌جلوبندی ثبت و وارد صف آماده‌سازی شد.",
    orderShipped:
      "سفارش {{orderId}} تحویل {{shippingMethod}} شد. کد رهگیری مرسوله: {{trackingCode}} — یدک‌جلوبندی",
    orderCancelled:
      "سفارش {{orderId}} در سیستم لغو گردید. در صورت پرداخت آنلاین، مبلغ طی ۲۴ ساعت به حساب شما عودت داده می‌شود.",
    lowStockAdmin:
      "هشدار انبار: موجودی قطعه «{{productTitle}}» ({{sku}}) به {{stock}} عدد رسید.",
  },
};

const SMS_TEMPLATE_META = [
  {
    key: "orderCreated",
    title: "پیامک تایید و ثبت سفارش مشتری",
    tokens: ["{{customerName}}", "{{orderId}}", "{{amount}}"],
  },
  {
    key: "orderShipped",
    title: "پیامک ارسال مرسوله و کد رهگیری",
    tokens: ["{{orderId}}", "{{shippingMethod}}", "{{trackingCode}}"],
  },
  {
    key: "orderCancelled",
    title: "پیامک لغو سفارش",
    tokens: ["{{orderId}}", "{{customerName}}"],
  },
  {
    key: "lowStockAdmin",
    title: "پیامک هشدار کسری انبار به مدیر",
    tokens: ["{{productTitle}}", "{{sku}}", "{{stock}}"],
  },
];

function renderSmsPreview(template = "") {
  return (template || "")
    .replaceAll("{{customerName}}", "علی رضایی")
    .replaceAll("{{orderId}}", "YDK-984210")
    .replaceAll("{{amount}}", "۴,۴۹۰,۰۰۰ تومان")
    .replaceAll("{{shippingMethod}}", "پیک فوری تهران")
    .replaceAll("{{trackingCode}}", "29845100984120045120")
    .replaceAll("{{productTitle}}", "پک کامل جلوبندی پژو ۲۰۶")
    .replaceAll("{{sku}}", "YDK-206-PACK-17")
    .replaceAll("{{stock}}", "۲");
}

export function SettingsFormView() {
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useSiteSettings();
  const updateSettings = useUpdateSiteSettings();
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(adminSettingsSchema),
    defaultValues: {
      storeName: "",
      storeSubtitle: "",
      supportPhone: "",
      supportPhoneRaw: "",
      whatsappPhone: "",
      address: "",
      workingHours: "",
      topAnnouncementText: "",
      heroBannerTitle: "",
      heroBannerSubtitle: "",
      freeShippingThreshold: 3500000,
      shippingMethods: [],
      priceUpdateMode: false,
      priceUpdateMessage: "",
      smsSettings: DEFAULT_SMS_SETTINGS,
    },
  });

  const { fields: shippingFields } = useFieldArray({
    control,
    name: "shippingMethods",
  });

  useEffect(() => {
    if (settings) {
      reset({
        storeName: settings.storeName || "",
        storeSubtitle: settings.storeSubtitle || "",
        supportPhone: settings.supportPhone || "",
        supportPhoneRaw: settings.supportPhoneRaw || "",
        whatsappPhone: settings.whatsappPhone || "",
        address: settings.address || "",
        workingHours: settings.workingHours || "",
        topAnnouncementText: settings.topAnnouncementText || "",
        heroBannerTitle: settings.heroBannerTitle || "",
        heroBannerSubtitle: settings.heroBannerSubtitle || "",
        freeShippingThreshold: settings.freeShippingThreshold ?? 3500000,
        shippingMethods: Array.isArray(settings.shippingMethods)
          ? settings.shippingMethods
          : [],
        priceUpdateMode: Boolean(settings.priceUpdateMode),
        priceUpdateMessage: settings.priceUpdateMessage || "",
        smsSettings: {
          ...DEFAULT_SMS_SETTINGS,
          ...(settings.smsSettings || {}),
          templates: {
            ...DEFAULT_SMS_SETTINGS.templates,
            ...(settings.smsSettings?.templates || {}),
          },
        },
      });
    }
  }, [settings, reset]);

  const smsTemplates = watch("smsSettings.templates") || DEFAULT_SMS_SETTINGS.templates;

  const appendToken = (templateKey, token) => {
    const current = smsTemplates[templateKey] || "";
    const next = current ? `${current} ${token}` : token;
    setValue(`smsSettings.templates.${templateKey}`, next, { shouldValidate: true });
  };

  const onSubmit = async (values) => {
    await updateSettings.mutateAsync(values);
  };

  const handleResetMock = () => {
    resetMockDb();
    queryClient.invalidateQueries();
    setResetDialogOpen(false);
    toast.success("داده‌های آزمایشی فروشگاه به حالت اولیه بازنشانی شد");
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-52 w-full rounded-xl" />
        <Skeleton className="h-52 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Tabs defaultValue="general" dir="rtl" className="space-y-5">
          <TabsList className="h-auto flex-wrap gap-1.5 bg-white border border-slate-200 p-1.5">
            <TabsTrigger value="general" className="gap-1.5 text-sm px-4 py-2">
              <Settings className="h-4 w-4" />
              <span>تنظیمات عمومی، ارسال و نوسان</span>
            </TabsTrigger>
            <TabsTrigger value="sms" className="gap-1.5 text-sm px-4 py-2">
              <MessageSquare className="h-4 w-4" />
              <span>قالب پیامک‌های خودکار</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-6">
            <Card className="bg-white">
              <CardHeader>
                <CardTitle className="text-base sm:text-lg font-black">
                  هویت فروشگاه و اطلاعات تماس
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="set-store-name">نام فروشگاه</Label>
                  <Input id="set-store-name" {...register("storeName")} />
                  {errors.storeName && (
                    <p className="text-xs text-red-600">{errors.storeName.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-subtitle">زیرعنوان فروشگاه</Label>
                  <Input id="set-subtitle" {...register("storeSubtitle")} />
                  {errors.storeSubtitle && (
                    <p className="text-xs text-red-600">{errors.storeSubtitle.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-phone">تلفن پشتیبانی نمایشی</Label>
                  <Input id="set-phone" {...register("supportPhone")} />
                  {errors.supportPhone && (
                    <p className="text-xs text-red-600">{errors.supportPhone.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-phone-raw">شماره تماس لینک `tel:` (انگلیسی)</Label>
                  <Input
                    id="set-phone-raw"
                    dir="ltr"
                    {...register("supportPhoneRaw")}
                    className="font-mono text-left"
                  />
                  {errors.supportPhoneRaw && (
                    <p className="text-xs text-red-600">
                      {errors.supportPhoneRaw.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-whatsapp">شماره واتساپ مشاوره</Label>
                  <Input id="set-whatsapp" {...register("whatsappPhone")} />
                  {errors.whatsappPhone && (
                    <p className="text-xs text-red-600">{errors.whatsappPhone.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-hours">ساعات کاری</Label>
                  <Input id="set-hours" {...register("workingHours")} />
                  {errors.workingHours && (
                    <p className="text-xs text-red-600">{errors.workingHours.message}</p>
                  )}
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="set-address">نشانی انبار و دفتر فروش</Label>
                  <Input id="set-address" {...register("address")} />
                  {errors.address && (
                    <p className="text-xs text-red-600">{errors.address.message}</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white">
              <CardHeader>
                <CardTitle className="text-base sm:text-lg font-black">
                  بنرهای اطلاع‌رسانی و صفحه اصلی
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="set-top-ann">متن نوار اطلاع‌رسانی بالای هدر</Label>
                  <Input id="set-top-ann" {...register("topAnnouncementText")} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="set-hero-title">تیتر پیش‌فرض بنر اصلی (Hero)</Label>
                    <Input id="set-hero-title" {...register("heroBannerTitle")} />
                    {errors.heroBannerTitle && (
                      <p className="text-xs text-red-600">
                        {errors.heroBannerTitle.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="set-hero-sub">زیرتیتر پیش‌فرض بنر اصلی</Label>
                    <Input id="set-hero-sub" {...register("heroBannerSubtitle")} />
                    {errors.heroBannerSubtitle && (
                      <p className="text-xs text-red-600">
                        {errors.heroBannerSubtitle.message}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white">
              <CardHeader>
                <CardTitle className="text-base sm:text-lg font-black">
                  تنظیمات ارسال و تعرفه حمل‌ونقل
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="max-w-sm space-y-1.5">
                  <Label htmlFor="set-free-ship">حداقل خرید برای ارسال رایگان (تومان)</Label>
                  <Input
                    id="set-free-ship"
                    dir="ltr"
                    {...register("freeShippingThreshold")}
                    className="font-mono text-left"
                  />
                  {errors.freeShippingThreshold && (
                    <p className="text-xs text-red-600">
                      {errors.freeShippingThreshold.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {shippingFields.map((field, idx) => (
                    <div
                      key={field.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-slate-900">
                          روش ارسال ({field.id})
                        </span>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs font-bold">عنوان</Label>
                        <Input
                          {...register(`shippingMethods.${idx}.title`)}
                          className="text-sm bg-white"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs font-bold">هزینه پایه (تومان)</Label>
                        <Input
                          dir="ltr"
                          {...register(`shippingMethods.${idx}.baseCost`)}
                          className="text-sm font-mono text-left bg-white"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs font-bold">برچسب کوتاه</Label>
                        <Input
                          {...register(`shippingMethods.${idx}.badge`)}
                          className="text-sm bg-white"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs font-bold">توضیحات</Label>
                        <Input
                          {...register(`shippingMethods.${idx}.description`)}
                          className="text-sm bg-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-amber-200">
              <CardHeader>
                <CardTitle className="text-base sm:text-lg font-black text-amber-900">
                  وضعیت اضطراری نوسان بازار
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <label className="flex items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 cursor-pointer">
                  <div>
                    <p className="text-sm font-black text-amber-950">
                      فعال‌سازی حالت نوسان قیمت (توقف ثبت سفارش آنلاین)
                    </p>
                    <p className="text-xs sm:text-sm text-amber-800 mt-1">
                      در زمان فعال بودن، مشتریان پیام استعلام تلفنی را در بالای سایت
                      مشاهده می‌کنند.
                    </p>
                  </div>
                  <Controller
                    control={control}
                    name="priceUpdateMode"
                    render={({ field }) => (
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    )}
                  />
                </label>

                <div className="space-y-1.5">
                  <Label htmlFor="set-vol-msg">متن پیام نوسان بازار</Label>
                  <textarea
                    id="set-vol-msg"
                    rows={3}
                    {...register("priceUpdateMessage")}
                    className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  />
                  {errors.priceUpdateMessage && (
                    <p className="text-xs text-red-600">
                      {errors.priceUpdateMessage.message}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sms" className="space-y-6">
            <Card className="bg-white">
              <CardHeader>
                <CardTitle className="text-base sm:text-lg font-black">
                  تنظیمات درگاه پیامک و ارسال خودکار
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 cursor-pointer">
                  <div>
                    <p className="text-sm font-black text-slate-900">
                      ارسال خودکار پیامک‌های وضعیت سفارش و هشدار انبار
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      در سرور بک‌اند بر اساس متغیرهای قالب زیر به وب‌سرویس پیامکی متصل
                      می‌شود.
                    </p>
                  </div>
                  <Controller
                    control={control}
                    name="smsSettings.enabled"
                    render={({ field }) => (
                      <Switch checked={Boolean(field.value)} onCheckedChange={field.onChange} />
                    )}
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="sms-provider">سرویس‌دهنده پیامک</Label>
                    <Input id="sms-provider" {...register("smsSettings.providerName")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sms-sender">شماره خط ارسال</Label>
                    <Input
                      id="sms-sender"
                      dir="ltr"
                      {...register("smsSettings.senderNumber")}
                      className="font-mono text-left"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sms-alert-phone">موبایل دریافت هشدار مدیر</Label>
                    <Input
                      id="sms-alert-phone"
                      dir="ltr"
                      {...register("smsSettings.adminAlertPhone")}
                      className="font-mono text-left"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {SMS_TEMPLATE_META.map((item) => (
                <Card key={item.key} className="bg-white">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-black text-slate-900">
                      {item.title}
                    </CardTitle>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-xs text-slate-500">متغیرهای قابل درج:</span>
                      {item.tokens.map((tok) => (
                        <button
                          key={tok}
                          type="button"
                          onClick={() => appendToken(item.key, tok)}
                          className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:border-orange-200 hover:text-accent transition-colors"
                        >
                          {tok}
                        </button>
                      ))}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <textarea
                      rows={3}
                      {...register(`smsSettings.templates.${item.key}`)}
                      className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    />
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-slate-500">
                          پیش‌نمایش پیامک ارسالی
                        </span>
                        <Badge variant="secondary" className="text-xs tabular-nums">
                          نمونه زنده
                        </Badge>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                        {renderSmsPreview(smsTemplates[item.key])}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={updateSettings.isPending}
            className="h-10 bg-accent hover:bg-orange-700 text-white text-sm font-bold gap-2 px-6"
          >
            {updateSettings.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            <span>ذخیره تنظیمات فروشگاه</span>
          </Button>
        </div>
      </form>

      {USE_MOCK && (
        <Card className="bg-white border-slate-200">
          <CardHeader>
            <CardTitle className="text-base font-black text-slate-900">
              ابزارهای دیتابیس آزمایشی (حالت ماک)
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-slate-600">
              در صورت نیاز به برگرداندن محصولات، سفارش‌ها و تنظیمات به وضعیت اولیه پروژه،
              می‌توانید حافظه لوکال ماک را بازنشانی کنید.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => setResetDialogOpen(true)}
              className="h-10 gap-1.5 text-sm font-bold shrink-0 text-red-600 border-red-200 hover:bg-red-50"
            >
              <RotateCcw className="h-4 w-4" />
              <span>بازنشانی داده‌های آزمایشی</span>
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              <span>بازنشانی داده‌های ماک</span>
            </DialogTitle>
            <DialogDescription className="pt-2">
              تمام تغییرات محصولات، سفارش‌های ثبت‌شده و تنظیمات ذخیره‌شده در مرورگر به
              مقادیر پیش‌فرض بازمی‌گردند. ادامه می‌دهید؟
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setResetDialogOpen(false)}
            >
              انصراف
            </Button>
            <Button type="button" variant="destructive" onClick={handleResetMock}>
              بله، بازنشانی شود
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
