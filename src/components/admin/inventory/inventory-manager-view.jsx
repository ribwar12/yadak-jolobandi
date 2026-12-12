"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Search,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useAdminDashboard,
  useAdminProducts,
  useBulkUpdatePricing,
} from "@/hooks/queries/use-admin";
import { useBrands, useCars } from "@/hooks/queries/use-catalog";
import { cn, formatNumber, formatPrice, toEnglishDigits } from "@/lib/utils";

function roundToTenThousand(value) {
  return Math.max(10000, Math.round(value / 10000) * 10000);
}

function parseNumericInput(raw) {
  const cleaned = toEnglishDigits(raw || "").replace(/[^\d]/g, "");
  if (cleaned === "") return "";
  return Number(cleaned);
}

export function InventoryManagerView() {
  const searchParams = useSearchParams();
  const initialStockStatus = searchParams.get("stockStatus") || "all";

  const [q, setQ] = useState("");
  const [carFilter, setCarFilter] = useState("all");
  const [brandFilter, setBrandFilter] = useState("all");
  const [stockStatus, setStockStatus] = useState(initialStockStatus);
  const [viewMode, setViewMode] = useState("simple");
  const [showBulkPricing, setShowBulkPricing] = useState(false);
  const [customPercent, setCustomPercent] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [edits, setEdits] = useState({});

  const { data: dashboard } = useAdminDashboard();
  const { data: productsData, isLoading } = useAdminProducts({
    page: 1,
    pageSize: 200,
    q: q.trim() || undefined,
    car: carFilter !== "all" ? carFilter : undefined,
    brand: brandFilter !== "all" ? brandFilter : undefined,
    stockStatus: stockStatus !== "all" ? stockStatus : undefined,
    sort: "stock_asc",
  });

  const { data: carsData } = useCars();
  const { data: brands } = useBrands();
  const bulkMutation = useBulkUpdatePricing();

  const products = useMemo(() => productsData?.items || [], [productsData]);
  const carFamilies = carsData?.families || [];

  const totalCatalogCount = dashboard?.kpis?.totalProductsCount ?? 0;
  const criticalCount = dashboard?.kpis?.lowStockCount ?? 0;
  const outCount = dashboard?.kpis?.outOfStockCount ?? 0;
  const lowOnlyCount = Math.max(0, criticalCount - outCount);
  const inStockCount = Math.max(0, totalCatalogCount - criticalCount);

  const dirtyEntries = useMemo(() => Object.entries(edits), [edits]);
  const dirtyCount = dirtyEntries.length;

  useEffect(() => {
    if (dirtyCount === 0) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirtyCount]);

  const getRowValues = (product) => {
    const patch = edits[product.id];
    return {
      price: patch?.price !== undefined ? patch.price : product.price,
      discountPrice:
        patch?.discountPrice !== undefined
          ? patch.discountPrice
          : product.discountPrice ?? "",
      stock: patch?.stock !== undefined ? patch.stock : product.stock,
      isActive:
        patch?.isActive !== undefined ? patch.isActive : product.isActive !== false,
    };
  };

  const updateRowField = (product, field, value) => {
    setEdits((prev) => {
      const current = prev[product.id] || {};
      const nextPatch = { ...current, [field]: value };

      const normalizedOriginal = {
        price: product.price,
        discountPrice: product.discountPrice ?? "",
        stock: product.stock,
        isActive: product.isActive !== false,
      };

      const merged = {
        ...normalizedOriginal,
        ...nextPatch,
      };

      const isIdentical =
        merged.price === normalizedOriginal.price &&
        merged.discountPrice === normalizedOriginal.discountPrice &&
        merged.stock === normalizedOriginal.stock &&
        merged.isActive === normalizedOriginal.isActive;

      if (isIdentical) {
        const clone = { ...prev };
        delete clone[product.id];
        return clone;
      }

      return { ...prev, [product.id]: nextPatch };
    });
  };

  const adjustStock = (product, delta) => {
    const currentStock = Number(getRowValues(product).stock || 0);
    updateRowField(product, "stock", Math.max(0, currentStock + delta));
  };

  const validationErrors = useMemo(() => {
    const errs = {};
    for (const [id, patch] of dirtyEntries) {
      const product = products.find((p) => p.id === id);
      if (!product) continue;

      const price = patch.price !== undefined ? patch.price : product.price;
      const discountPrice =
        patch.discountPrice !== undefined
          ? patch.discountPrice
          : product.discountPrice ?? "";
      const stock = patch.stock !== undefined ? patch.stock : product.stock;

      if (price === "" || Number(price) <= 0) {
        errs[id] = "قیمت اصلی نامعتبر است";
        continue;
      }
      if (
        discountPrice !== "" &&
        discountPrice !== null &&
        (Number(discountPrice) <= 0 || Number(discountPrice) >= Number(price))
      ) {
        errs[id] = "قیمت تخفیف باید کمتر از قیمت اصلی باشد";
        continue;
      }
      if (stock === "" || Number(stock) < 0) {
        errs[id] = "موجودی نمی‌تواند منفی باشد";
      }
    }
    return errs;
  }, [dirtyEntries, products]);

  const hasErrors = Object.keys(validationErrors).length > 0;

  const allFilteredSelected =
    products.length > 0 && products.every((p) => selectedIds.includes(p.id));

  const toggleSelectAll = (checked) => {
    if (checked) {
      setSelectedIds(products.map((p) => p.id));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleRowSelect = (id, checked) => {
    setSelectedIds((prev) =>
      checked ? [...new Set([...prev, id])] : prev.filter((item) => item !== id)
    );
  };

  const applyPercentageChange = (percent) => {
    const numericPercent = Number(toEnglishDigits(percent));
    if (!Number.isFinite(numericPercent) || numericPercent === 0) {
      toast.error("لطفاً درصد تغییر معتبری وارد کنید");
      return;
    }

    const targetProducts =
      selectedIds.length > 0
        ? products.filter((p) => selectedIds.includes(p.id))
        : products;

    if (targetProducts.length === 0) {
      toast.error("کالایی برای اعمال تغییر قیمت وجود ندارد");
      return;
    }

    const factor = 1 + numericPercent / 100;

    setEdits((prev) => {
      const next = { ...prev };
      for (const product of targetProducts) {
        const currentPatch = next[product.id] || {};
        const basePrice =
          currentPatch.price !== undefined && currentPatch.price !== ""
            ? Number(currentPatch.price)
            : product.price;
        const baseDiscount =
          currentPatch.discountPrice !== undefined
            ? currentPatch.discountPrice
            : product.discountPrice ?? "";

        const nextPrice = roundToTenThousand(basePrice * factor);
        let nextDiscount = baseDiscount;
        if (baseDiscount !== "" && baseDiscount !== null && Number(baseDiscount) > 0) {
          const scaledDiscount = roundToTenThousand(Number(baseDiscount) * factor);
          nextDiscount = scaledDiscount < nextPrice ? scaledDiscount : "";
        }

        next[product.id] = {
          ...currentPatch,
          price: nextPrice,
          discountPrice: nextDiscount,
        };
      }
      return next;
    });

    toast.info(
      `تغییر ${numericPercent > 0 ? "+" : ""}${formatNumber(
        numericPercent
      )}٪ روی ${formatNumber(targetProducts.length)} کالا پیش‌نمایش شد (برای ثبت نهایی ذخیره کنید)`
    );
  };

  const handleSaveAll = async () => {
    if (dirtyCount === 0 || hasErrors) return;

    const payload = dirtyEntries
      .map(([id, patch]) => {
        const product = products.find((p) => p.id === id);
        if (!product) return null;
        const price = Number(patch.price !== undefined ? patch.price : product.price);
        const rawDiscount =
          patch.discountPrice !== undefined
            ? patch.discountPrice
            : product.discountPrice ?? "";
        const discountPrice =
          rawDiscount === "" || rawDiscount === null ? null : Number(rawDiscount);
        const stock = Number(patch.stock !== undefined ? patch.stock : product.stock);
        const isActive =
          patch.isActive !== undefined ? patch.isActive : product.isActive !== false;

        return { id, price, discountPrice, stock, isActive };
      })
      .filter(Boolean);

    await bulkMutation.mutateAsync(payload);
    setEdits({});
    setSelectedIds([]);
  };

  const handleExportCsv = () => {
    if (products.length === 0) return;

    const headers = [
      "SKU",
      "عنوان قطعه",
      "برند",
      "موجودی انبار",
      "قیمت اصلی (تومان)",
      "قیمت تخفیف (تومان)",
      "وضعیت",
    ];
    const rows = products.map((p) => {
      const vals = getRowValues(p);
      return [
        p.sku,
        `"${(p.title || "").replace(/"/g, '""')}"`,
        `"${(p.brand?.name || "").replace(/"/g, '""')}"`,
        vals.stock,
        vals.price,
        vals.discountPrice === "" ? "" : vals.discountPrice,
        vals.isActive ? "فعال" : "غیرفعال",
      ].join(",");
    });

    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `yadak-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const summaryCards = [
    {
      key: "in_stock",
      label: "موجودی کافی (بیش از ۵)",
      count: inStockCount,
      icon: CheckCircle2,
      activeClass: "border-emerald-500 ring-2 ring-emerald-100",
      iconClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      key: "low",
      label: "رو به اتمام (۱ تا ۵ عدد)",
      count: lowOnlyCount,
      icon: AlertTriangle,
      activeClass: "border-amber-500 ring-2 ring-amber-100",
      iconClass: "bg-amber-50 text-amber-700 border-amber-200",
    },
    {
      key: "out",
      label: "ناموجود (نیازمند شارژ)",
      count: outCount,
      icon: AlertCircle,
      activeClass: "border-red-500 ring-2 ring-red-100",
      iconClass: "bg-red-50 text-red-700 border-red-200",
    },
  ];

  return (
    <div className={cn("space-y-4", dirtyCount > 0 && "pb-24")}>
      {/* کارت‌های فیلتر یک‌کلیکی وضعیت انبار */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const isActive = stockStatus === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setStockStatus(isActive ? "all" : card.key)}
              className="text-right block w-full"
            >
              <Card
                className={cn(
                  "bg-white p-4 flex items-center justify-between gap-3 transition-all hover:border-slate-300",
                  isActive && card.activeClass
                )}
              >
                <div>
                  <p className="text-xs sm:text-sm font-bold text-slate-500">
                    {card.label}
                  </p>
                  <p className="mt-1.5 text-2xl font-black text-slate-900 tabular-nums">
                    {formatNumber(card.count)} قلم
                  </p>
                </div>
                <div
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border",
                    card.iconClass
                  )}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </Card>
            </button>
          );
        })}
      </div>

      {/* فیلترها و ابزارهای انبار */}
      <Card className="bg-white p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 flex-1">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="جستجوی نام قطعه یا کد SKU..."
                className="pr-9 h-10 text-sm"
              />
            </div>

            <Select value={carFilter} onValueChange={setCarFilter}>
              <SelectTrigger className="h-10 text-sm">
                <SelectValue placeholder="همه خودروها" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">همه خانواده‌های خودرو</SelectItem>
                {carFamilies.map((fam) => (
                  <SelectItem key={fam.id} value={fam.id}>
                    {fam.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={brandFilter} onValueChange={setBrandFilter}>
              <SelectTrigger className="h-10 text-sm">
                <SelectValue placeholder="همه برندها" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">همه برندهای تولیدکننده</SelectItem>
                {(brands || []).map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={stockStatus} onValueChange={setStockStatus}>
              <SelectTrigger className="h-10 text-sm">
                <SelectValue placeholder="وضعیت موجودی" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">همه وضعیت‌های انبار</SelectItem>
                <SelectItem value="in_stock">موجودی کافی (بیش از ۵)</SelectItem>
                <SelectItem value="critical">هشدار کسری (۵ عدد و کمتر)</SelectItem>
                <SelectItem value="low">رو به اتمام (۱ تا ۵)</SelectItem>
                <SelectItem value="out">ناموجود (۰)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleExportCsv}
            disabled={products.length === 0}
            className="h-10 gap-1.5 text-sm font-bold shrink-0"
          >
            <Download className="h-4 w-4" />
            <span>خروجی انبار CSV</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
              {[
                { key: "simple", label: "نمای سریع" },
                { key: "full", label: "نمای کامل (با ستون تخفیف)" },
              ].map((mode) => (
                <button
                  key={mode.key}
                  type="button"
                  onClick={() => setViewMode(mode.key)}
                  className={cn(
                    "rounded-md px-3 py-1 text-xs font-bold transition-colors",
                    viewMode === mode.key
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowBulkPricing((prev) => !prev)}
              className="h-9 gap-1.5 text-xs font-bold"
            >
              <TrendingUp className="h-3.5 w-3.5 text-accent" />
              <span>بروزرسانی گروهی قیمت</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-slate-400 transition-transform",
                  showBulkPricing && "rotate-180"
                )}
              />
            </Button>
          </div>

          <span className="text-xs sm:text-sm font-semibold text-slate-500 tabular-nums">
            نمایش {formatNumber(products.length)} کالا (مرتب‌شده از کمترین موجودی)
          </span>
        </div>

        {showBulkPricing && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <span className="text-xs sm:text-sm font-bold text-slate-700 ml-1">
              تغییر درصدی قیمت{" "}
              {selectedIds.length > 0
                ? `(${formatNumber(selectedIds.length)} ردیف انتخاب‌شده)`
                : "(کل لیست فیلترشده)"}
              :
            </span>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => applyPercentageChange(5)}
              className="h-9 bg-white text-xs sm:text-sm font-bold"
            >
              +۵٪ تورم
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => applyPercentageChange(10)}
              className="h-9 bg-white text-xs sm:text-sm font-bold"
            >
              +۱۰٪ کارخانه
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => applyPercentageChange(-5)}
              className="h-9 bg-white text-xs sm:text-sm font-bold"
            >
              -۵٪ تخفیف
            </Button>

            <div className="flex items-center gap-1.5">
              <Input
                dir="ltr"
                value={customPercent}
                onChange={(e) => setCustomPercent(e.target.value)}
                placeholder="% دلخواه"
                className="h-9 w-24 bg-white text-center text-sm font-mono"
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => applyPercentageChange(customPercent)}
                className="h-9 text-xs sm:text-sm font-bold"
              >
                اعمال
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* جدول موجودی و قیمت */}
      <Card className="bg-white overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="قطعه یا پکی با این فیلتر یافت نشد"
              description="فیلترهای جستجو را تغییر دهید یا پاکسازی کنید."
              actionLabel="پاکسازی فیلترها"
              onAction={() => {
                setQ("");
                setCarFilter("all");
                setBrandFilter("all");
                setStockStatus("all");
              }}
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 pr-4 pl-2">
                  <Checkbox
                    checked={allFilteredSelected}
                    onCheckedChange={(val) => toggleSelectAll(Boolean(val))}
                    aria-label="انتخاب همه"
                  />
                </TableHead>
                <TableHead>اطلاعات قطعه و کد SKU</TableHead>
                <TableHead className="w-64">موجودی انبار و شارژ سریع</TableHead>
                <TableHead className="w-44">قیمت اصلی (تومان)</TableHead>
                {viewMode === "full" && (
                  <TableHead className="w-44">قیمت تخفیف (تومان)</TableHead>
                )}
                <TableHead className="w-24 text-center">وضعیت</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => {
                const isDirty = Boolean(edits[product.id]);
                const rowError = validationErrors[product.id];
                const vals = getRowValues(product);

                const liveDiscountPercent =
                  vals.price > 0 &&
                  vals.discountPrice !== "" &&
                  Number(vals.discountPrice) > 0 &&
                  Number(vals.discountPrice) < Number(vals.price)
                    ? Math.round(
                        ((Number(vals.price) - Number(vals.discountPrice)) /
                          Number(vals.price)) *
                          100
                      )
                    : 0;

                return (
                  <TableRow
                    key={product.id}
                    className={cn(
                      isDirty && "bg-amber-50/75 hover:bg-amber-50",
                      rowError && "bg-red-50/80 hover:bg-red-50"
                    )}
                  >
                    <TableCell className="w-12 pr-4 pl-2">
                      <Checkbox
                        checked={selectedIds.includes(product.id)}
                        onCheckedChange={(val) =>
                          toggleRowSelect(product.id, Boolean(val))
                        }
                        aria-label={`انتخاب ${product.title}`}
                      />
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            product.images?.[0] || "/images/products/suspension-pack.svg"
                          }
                          alt={product.title}
                          className="h-11 w-11 rounded-lg border border-slate-200 bg-slate-50 object-contain p-1 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-sm font-bold text-slate-900 line-clamp-1">
                              {product.title}
                            </p>
                            {isDirty && (
                              <Badge variant="warning" className="text-xs px-2 py-0">
                                تغییر یافته
                              </Badge>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-slate-700">
                              {product.sku}
                            </span>
                            <span>•</span>
                            <span>{product.brand?.name || "—"}</span>
                            <span>•</span>
                            <span>
                              {formatNumber(product.compatibleCarIds?.length || 0)} خودرو
                            </span>
                          </div>
                          {rowError && (
                            <p className="mt-1 text-xs font-bold text-red-600">
                              {rowError}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-9 w-8 shrink-0"
                          onClick={() => adjustStock(product, -1)}
                          aria-label="کاهش موجودی"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </Button>
                        <Input
                          dir="ltr"
                          value={vals.stock === "" ? "" : String(vals.stock)}
                          onChange={(e) =>
                            updateRowField(
                              product,
                              "stock",
                              parseNumericInput(e.target.value)
                            )
                          }
                          className={cn(
                            "h-9 w-16 text-center font-mono text-sm font-bold tabular-nums",
                            edits[product.id]?.stock !== undefined &&
                              "border-amber-400 bg-white"
                          )}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-9 w-8 shrink-0"
                          onClick={() => adjustStock(product, 1)}
                          aria-label="افزایش موجودی"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => adjustStock(product, 5)}
                          className="h-9 px-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50 shrink-0 tabular-nums"
                          title="افزودن ۵ عدد به موجودی"
                        >
                          +۵
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => adjustStock(product, 10)}
                          className="h-9 px-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50 shrink-0 tabular-nums"
                          title="افزودن ۱۰ عدد به موجودی"
                        >
                          +۱۰
                        </Button>
                      </div>
                      <p
                        className={cn(
                          "mt-1 text-xs font-bold",
                          Number(vals.stock) <= 0
                            ? "text-red-600"
                            : Number(vals.stock) <= 5
                            ? "text-amber-600"
                            : "text-emerald-600"
                        )}
                      >
                        {Number(vals.stock) <= 0
                          ? "ناموجود"
                          : Number(vals.stock) <= 5
                          ? "رو به اتمام"
                          : "موجود در انبار"}
                      </p>
                    </TableCell>

                    <TableCell>
                      <Input
                        dir="ltr"
                        value={vals.price === "" ? "" : String(vals.price)}
                        onChange={(e) =>
                          updateRowField(
                            product,
                            "price",
                            parseNumericInput(e.target.value)
                          )
                        }
                        className={cn(
                          "h-9 text-left font-mono text-sm font-bold tabular-nums",
                          edits[product.id]?.price !== undefined &&
                            "border-amber-400 bg-white"
                        )}
                      />
                      {edits[product.id]?.price !== undefined && (
                        <p className="mt-1 text-xs text-slate-500 line-through tabular-nums">
                          قبلی: {formatPrice(product.price)}
                        </p>
                      )}
                      {viewMode === "simple" && vals.discountPrice && (
                        <p className="mt-1 text-xs text-slate-500 tabular-nums">
                          تخفیف: {formatPrice(vals.discountPrice)}
                        </p>
                      )}
                    </TableCell>

                    {viewMode === "full" && (
                      <TableCell>
                        <Input
                          dir="ltr"
                          value={
                            vals.discountPrice === "" || vals.discountPrice === null
                              ? ""
                              : String(vals.discountPrice)
                          }
                          placeholder="بدون تخفیف"
                          onChange={(e) =>
                            updateRowField(
                              product,
                              "discountPrice",
                              parseNumericInput(e.target.value)
                            )
                          }
                          className={cn(
                            "h-9 text-left font-mono text-sm font-bold tabular-nums",
                            edits[product.id]?.discountPrice !== undefined &&
                              "border-amber-400 bg-white"
                          )}
                        />
                        {liveDiscountPercent > 0 && (
                          <p className="mt-1 text-xs font-bold text-emerald-700 tabular-nums">
                            {formatNumber(liveDiscountPercent)}٪ تخفیف
                          </p>
                        )}
                      </TableCell>
                    )}

                    <TableCell className="text-center">
                      <Switch
                        checked={vals.isActive}
                        onCheckedChange={(checked) =>
                          updateRowField(product, "isActive", checked)
                        }
                        aria-label={`وضعیت فعال بودن ${product.title}`}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {dirtyCount > 0 && (
        <div className="fixed bottom-4 left-4 right-4 lg:right-[19rem] z-40 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3.5 text-white shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Badge className="bg-amber-500 text-slate-950 text-xs font-black tabular-nums">
                {formatNumber(dirtyCount)} کالا
              </Badge>
              <div className="text-sm">
                <p className="font-extrabold">
                  {formatNumber(dirtyCount)} کالا در جدول ویرایش شده و آماده ثبت است
                </p>
                {hasErrors && (
                  <p className="text-xs text-red-300 font-semibold mt-0.5">
                    لطفاً خطاهای قرمز رنگ جدول را پیش از ذخیره اصلاح کنید.
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEdits({})}
                disabled={bulkMutation.isPending}
                className="h-9 border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white gap-1.5 text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                <span>بازگردانی تغییرات</span>
              </Button>
              <Button
                type="button"
                onClick={handleSaveAll}
                disabled={hasErrors || bulkMutation.isPending}
                className="h-9 bg-accent hover:bg-orange-700 text-white gap-1.5 text-sm font-extrabold"
              >
                {bulkMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                <span>ذخیره تغییرات انبار</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
