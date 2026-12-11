"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Loader2,
  MapPin,
  Phone,
  Plus,
  Trash2,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import {
  useAddAddress,
  useAddresses,
  useDeleteAddress,
  useUpdateAddress,
} from "@/hooks/queries/use-auth";
import { useProvinces } from "@/hooks/queries/use-catalog";
import { cn, toEnglishDigits } from "@/lib/utils";

export function AddressesSection({ user }) {
  const { data: addresses = [], isLoading } = useAddresses();
  const { data: provinces = [] } = useProvinces();
  const addAddress = useAddAddress();
  const updateAddress = useUpdateAddress();
  const deleteAddress = useDeleteAddress();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    title: "",
    recipientName: "",
    phone: "",
    province: "تهران",
    city: "تهران",
    postalCode: "",
    address: "",
    isDefault: true,
  });

  const activeProvince = useMemo(
    () => provinces.find((p) => p.name === form.province) || provinces[0],
    [provinces, form.province]
  );
  const cities = activeProvince?.cities || ["تهران"];

  const openNewForm = () => {
    setEditingId(null);
    setForm({
      title: "",
      recipientName: user?.fullName || user?.username || "",
      phone: user?.phone || "",
      province: user?.province || "تهران",
      city: user?.city || "تهران",
      postalCode: "",
      address: "",
      isDefault: addresses.length === 0,
    });
    setShowForm(true);
  };

  const openEditForm = (addr) => {
    setEditingId(addr.id);
    setForm({
      title: addr.title || "",
      recipientName: addr.recipientName || "",
      phone: addr.phone || "",
      province: addr.province || "تهران",
      city: addr.city || "تهران",
      postalCode: addr.postalCode || "",
      address: addr.address || "",
      isDefault: Boolean(addr.isDefault),
    });
    setShowForm(true);
  };

  const handleProvinceChange = (provinceName) => {
    const matched = provinces.find((p) => p.name === provinceName);
    setForm((prev) => ({
      ...prev,
      province: provinceName,
      city: matched?.cities?.[0] || "",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanPhone = toEnglishDigits(form.phone).trim();
    const cleanPostal = toEnglishDigits(form.postalCode).trim();

    if (!form.title.trim()) {
      toast.error("عنوان آدرس را وارد کنید (مثلاً: خانه یا تعمیرگاه)");
      return;
    }
    if (!form.recipientName.trim()) {
      toast.error("نام گیرنده را وارد کنید");
      return;
    }
    if (!/^09\d{9}$/.test(cleanPhone)) {
      toast.error("شماره موبایل معتبر ۱۱ رقمی وارد کنید");
      return;
    }
    if (!/^\d{10}$/.test(cleanPostal)) {
      toast.error("کد پستی باید دقیقاً ۱۰ رقم باشد");
      return;
    }
    if (form.address.trim().length < 5) {
      toast.error("نشانی کامل را با جزئیات بیشتر وارد کنید");
      return;
    }

    const payload = {
      ...form,
      title: form.title.trim(),
      recipientName: form.recipientName.trim(),
      phone: cleanPhone,
      postalCode: cleanPostal,
      address: form.address.trim(),
    };

    try {
      if (editingId) {
        await updateAddress.mutateAsync({ id: editingId, payload });
      } else {
        await addAddress.mutateAsync(payload);
      }
      setShowForm(false);
      setEditingId(null);
    } catch {
      // خطا توسط هوک نمایش داده می‌شود
    }
  };

  const isSaving = addAddress.isPending || updateAddress.isPending;

  return (
    <div className="space-y-5">
      {/* هدر صفحه دفترچه آدرس */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-black text-slate-900">
            دفترچه آدرس من
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            آدرس‌های تحویل سفارش خود را مدیریت کنید.
          </p>
        </div>

        <Button
          type="button"
          variant="accent"
          size="sm"
          onClick={openNewForm}
          className="gap-1.5 font-bold self-start sm:self-center shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>افزودن آدرس</span>
        </Button>
      </div>

      {/* فرم بازشونده ثبت / ویرایش آدرس */}
      {showForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-base font-black text-slate-900">
              {editingId ? "ویرایش آدرس" : "ثبت آدرس جدید"}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              aria-label="بستن فرم"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="addr-title" className="text-xs font-bold">
                  عنوان آدرس *
                </Label>
                <Input
                  id="addr-title"
                  placeholder="مثلاً خانه یا تعمیرگاه"
                  value={form.title}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="addr-recipient" className="text-xs font-bold">
                  نام گیرنده *
                </Label>
                <Input
                  id="addr-recipient"
                  placeholder="نام و نام خانوادگی"
                  value={form.recipientName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, recipientName: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="addr-phone" className="text-xs font-bold">
                  شماره موبایل *
                </Label>
                <Input
                  id="addr-phone"
                  type="tel"
                  inputMode="numeric"
                  dir="ltr"
                  placeholder="09123456789"
                  value={form.phone}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      phone: toEnglishDigits(e.target.value)
                        .replace(/\D/g, "")
                        .slice(0, 11),
                    }))
                  }
                  className="text-right font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="addr-postal" className="text-xs font-bold">
                  کد پستی *
                </Label>
                <Input
                  id="addr-postal"
                  inputMode="numeric"
                  dir="ltr"
                  placeholder="۱۰ رقم"
                  value={form.postalCode}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      postalCode: toEnglishDigits(e.target.value)
                        .replace(/\D/g, "")
                        .slice(0, 10),
                    }))
                  }
                  className="text-right font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="addr-province" className="text-xs font-bold">
                  استان *
                </Label>
                <select
                  id="addr-province"
                  value={form.province}
                  onChange={(e) => handleProvinceChange(e.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:border-accent focus:outline-none"
                >
                  {provinces.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="addr-city" className="text-xs font-bold">
                  شهر *
                </Label>
                <select
                  id="addr-city"
                  value={form.city}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, city: e.target.value }))
                  }
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:border-accent focus:outline-none"
                >
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="addr-full" className="text-xs font-bold">
                نشانی کامل *
              </Label>
              <textarea
                id="addr-full"
                rows={3}
                placeholder="خیابان، کوچه، پلاک، واحد و..."
                value={form.address}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, address: e.target.value }))
                }
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:border-accent focus:outline-none"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, isDefault: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 accent-[#ea580c]"
              />
              <span>انتخاب به‌عنوان آدرس پیش‌فرض</span>
            </label>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                type="submit"
                variant="accent"
                disabled={isSaving}
                className="gap-1.5 font-extrabold"
              >
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>ذخیره آدرس</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
              >
                انصراف
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* لیست آدرس‌ها */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      ) : addresses.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="هنوز آدرسی ثبت نکرده‌اید"
          description="برای ثبت سفارش، ابتدا یک آدرس به دفترچه خود اضافه کنید."
          actionLabel="افزودن اولین آدرس"
          onAction={openNewForm}
          className="rounded-2xl border border-slate-200 bg-white py-14"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={cn(
                "rounded-2xl border bg-white p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-4",
                addr.isDefault ? "border-accent ring-1 ring-orange-100" : "border-slate-200"
              )}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-accent shrink-0" />
                    <h3 className="text-sm font-black text-slate-900">
                      {addr.title}
                    </h3>
                  </div>
                  {addr.isDefault && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      آدرس پیش‌فرض
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {addr.province}، {addr.city} — {addr.address}
                </p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <User className="h-3.5 w-3.5" />
                    {addr.recipientName}
                  </span>
                  <span dir="ltr" className="inline-flex items-center gap-1 font-mono">
                    <Phone className="h-3.5 w-3.5" />
                    {addr.phone}
                  </span>
                  <span className="font-mono">کد پستی: {addr.postalCode}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                {!addr.isDefault ? (
                  <button
                    type="button"
                    disabled={updateAddress.isPending}
                    onClick={() =>
                      updateAddress.mutate({
                        id: addr.id,
                        payload: { isDefault: true },
                      })
                    }
                    className="text-xs font-bold text-accent hover:underline"
                  >
                    انتخاب به‌عنوان پیش‌فرض
                  </button>
                ) : (
                  <span className="text-[11px] font-semibold text-slate-400">
                    پیش‌فرض هنگام تسویه
                  </span>
                )}

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => openEditForm(addr)}
                    className="h-8 gap-1 px-2.5 text-xs text-slate-600 hover:text-slate-900"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    ویرایش
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={deleteAddress.isPending}
                    onClick={() => deleteAddress.mutate(addr.id)}
                    className="h-8 gap-1 px-2.5 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    حذف
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
