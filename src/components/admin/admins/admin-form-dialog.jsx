"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import {
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Switch } from "@/components/ui/switch";
import { useCreateAdmin, useUpdateAdmin } from "@/hooks/queries/use-admin";
import {
  ADMIN_PERMISSION_GROUPS,
  ADMIN_PERMISSIONS,
  ADMIN_ROLE_PRESETS,
  ALL_ADMIN_PERMISSION_KEYS,
} from "@/lib/admin-permissions";
import { cn, formatNumber } from "@/lib/utils";
import { adminStaffCreateSchema, adminStaffUpdateSchema } from "@/schemas/admin.schema";
import { useAuthStore } from "@/store/use-auth-store";

const SELECTABLE_ROLE_PRESETS = [
  ADMIN_ROLE_PRESETS.super_admin,
  ADMIN_ROLE_PRESETS.operations_manager,
  ADMIN_ROLE_PRESETS.pricing_manager,
  ADMIN_ROLE_PRESETS.warehouse_operator,
];

function detectPresetForPermissions(perms) {
  const sorted = [...perms].sort().join(",");
  const match = SELECTABLE_ROLE_PRESETS.find(
    (preset) => [...preset.permissions].sort().join(",") === sorted
  );
  return match ? match.key : "custom";
}

function getDefaultValues(admin) {
  if (admin) {
    const adminRole = admin.adminRole || "super_admin";
    return {
      fullName: admin.fullName || "",
      username: admin.username || "",
      phone: admin.phone || "",
      password: "",
      adminRole,
      permissions:
        adminRole === "super_admin"
          ? [...ALL_ADMIN_PERMISSION_KEYS]
          : Array.isArray(admin.permissions)
          ? admin.permissions
          : [],
      isActive: admin.isActive !== false,
    };
  }

  return {
    fullName: "",
    username: "",
    phone: "",
    password: "",
    adminRole: "warehouse_operator",
    permissions: [...ADMIN_ROLE_PRESETS.warehouse_operator.permissions],
    isActive: true,
  };
}

export function AdminFormDialog({ open, onOpenChange, admin = null }) {
  const currentUser = useAuthStore((s) => s.user);
  const createAdmin = useCreateAdmin();
  const updateAdmin = useUpdateAdmin();

  const [showPassword, setShowPassword] = useState(false);
  const [showAdvancedPerms, setShowAdvancedPerms] = useState(false);

  const isEditing = Boolean(admin);
  const isSelf = Boolean(admin && currentUser?.id === admin.id);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(isEditing ? adminStaffUpdateSchema : adminStaffCreateSchema),
    defaultValues: getDefaultValues(admin),
  });

  useEffect(() => {
    if (open) {
      setShowPassword(false);
      setShowAdvancedPerms(admin?.adminRole === "custom");
      reset(getDefaultValues(admin));
    }
  }, [open, admin, reset]);

  const adminRole = watch("adminRole");
  const permissions = watch("permissions") || [];

  const handleRolePresetChange = (nextRole) => {
    setValue("adminRole", nextRole, { shouldValidate: true });
    if (nextRole !== "custom" && ADMIN_ROLE_PRESETS[nextRole]) {
      setValue("permissions", [...ADMIN_ROLE_PRESETS[nextRole].permissions], {
        shouldValidate: true,
      });
    }
  };

  const handleTogglePermission = (permKey) => {
    if (adminRole === "super_admin") return;
    if (isSelf && permKey === "admins:manage") return;

    const nextPerms = permissions.includes(permKey)
      ? permissions.filter((p) => p !== permKey)
      : [...permissions, permKey];

    setValue("permissions", nextPerms, { shouldValidate: true });
    setValue("adminRole", detectPresetForPermissions(nextPerms), {
      shouldValidate: true,
    });
  };

  const onSubmit = async (values) => {
    const payload = {
      fullName: values.fullName,
      username: values.username,
      phone: values.phone,
      adminRole: values.adminRole,
      permissions:
        values.adminRole === "super_admin"
          ? [...ALL_ADMIN_PERMISSION_KEYS]
          : values.permissions,
      isActive: values.isActive,
      ...(values.password ? { password: values.password } : {}),
    };

    if (isEditing) {
      await updateAdmin.mutateAsync({ id: admin.id, payload });
    } else {
      await createAdmin.mutateAsync(payload);
    }
    onOpenChange(false);
  };

  const isPending = createAdmin.isPending || updateAdmin.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-accent" />
            <span>{isEditing ? "ویرایش مدیر و سطح دسترسی" : "افزودن مدیر جدید"}</span>
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            مشخصات ورود را وارد کرده و یکی از نقش‌های آماده مدیریتی را انتخاب کنید.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="adm-name">نام و نام خانوادگی *</Label>
              <Input
                id="adm-name"
                {...register("fullName")}
                placeholder="مثلاً: رضا کریمی"
              />
              {errors.fullName && (
                <p className="text-xs font-semibold text-red-600">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="adm-username">نام کاربری ورود *</Label>
              <Input
                id="adm-username"
                dir="ltr"
                {...register("username")}
                placeholder="anbar"
                className="font-mono text-left"
              />
              {errors.username && (
                <p className="text-xs font-semibold text-red-600">
                  {errors.username.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="adm-phone">شماره موبایل *</Label>
              <Input
                id="adm-phone"
                dir="ltr"
                {...register("phone")}
                placeholder="09120000001"
                className="font-mono text-left"
              />
              {errors.phone && (
                <p className="text-xs font-semibold text-red-600">
                  {errors.phone.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="adm-password">
                {isEditing ? "رمز عبور جدید (اختیاری)" : "رمز عبور ورود *"}
              </Label>
              <div className="relative">
                <Input
                  id="adm-password"
                  type={showPassword ? "text" : "password"}
                  dir="ltr"
                  {...register("password")}
                  placeholder={isEditing ? "خالی = بدون تغییر" : "حداقل ۶ کاراکتر"}
                  className="font-mono text-left pl-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? "مخفی کردن رمز" : "نمایش رمز"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs font-semibold text-red-600">
                  {errors.password.message}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-sm font-black text-slate-900">
                انتخاب نقش مدیر
              </Label>
              {adminRole === "custom" && (
                <Badge variant="secondary" className="text-xs font-bold">
                  دسترسی سفارشی ({formatNumber(permissions.length)} از{" "}
                  {formatNumber(ADMIN_PERMISSIONS.length)})
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SELECTABLE_ROLE_PRESETS.map((preset) => {
                const selected = adminRole === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => handleRolePresetChange(preset.key)}
                    className={cn(
                      "flex flex-col justify-between text-right rounded-xl border p-3.5 transition-all bg-white",
                      selected
                        ? "border-accent ring-2 ring-orange-100 shadow-sm"
                        : "border-slate-200 hover:border-slate-300"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2 w-full">
                      <span className="text-sm font-black text-slate-900">
                        {preset.label}
                      </span>
                      <span
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                          selected
                            ? "border-accent bg-accent text-white"
                            : "border-slate-300 bg-slate-50"
                        )}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                      {preset.description}
                    </p>
                    <div className="mt-2.5 pt-2 border-t border-slate-100 w-full flex items-center justify-between text-xs font-bold text-slate-600 tabular-nums">
                      <span>سطوح مجاز:</span>
                      <span>
                        {formatNumber(preset.permissions.length)} بخش
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={() => setShowAdvancedPerms((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-800 hover:bg-slate-50 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-accent" />
                  <span>
                    شخصی‌سازی دسترسی‌ها (پیشرفته — {formatNumber(permissions.length)} از{" "}
                    {formatNumber(ADMIN_PERMISSIONS.length)})
                  </span>
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-slate-500 transition-transform duration-200",
                    showAdvancedPerms && "rotate-180"
                  )}
                />
              </button>

              {showAdvancedPerms && (
                <div className="mt-3 space-y-3">
                  {adminRole === "super_admin" && (
                    <p className="text-xs font-bold text-orange-700 bg-orange-50 border border-orange-200 rounded-lg px-3 py-2">
                      مدیر ارشد به‌صورت پیش‌فرض به تمام بخش‌ها دسترسی کامل دارد. برای
                      محدود کردن دسترسی‌ها، نقش را به گزینه دیگری تغییر دهید یا تیک یکی
                      از بخش‌ها را بردارید.
                    </p>
                  )}

                  {ADMIN_PERMISSION_GROUPS.map((group) => (
                    <div
                      key={group.key}
                      className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5"
                    >
                      <p className="text-xs font-black text-slate-700 border-b border-slate-100 pb-1.5">
                        {group.label}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {group.items.map((perm) => {
                          const checked =
                            adminRole === "super_admin" ||
                            permissions.includes(perm.key);
                          const locked =
                            adminRole === "super_admin" ||
                            (isSelf && perm.key === "admins:manage");

                          return (
                            <label
                              key={perm.key}
                              className={cn(
                                "flex items-center gap-2 rounded-lg border px-2.5 py-2 transition-colors",
                                checked
                                  ? "border-orange-200 bg-orange-50/40"
                                  : "border-slate-200 bg-white",
                                locked
                                  ? "cursor-not-allowed opacity-80"
                                  : "cursor-pointer hover:border-slate-300"
                              )}
                            >
                              <Checkbox
                                checked={checked}
                                disabled={locked}
                                onCheckedChange={() => handleTogglePermission(perm.key)}
                              />
                              <span className="text-xs sm:text-sm font-semibold text-slate-800">
                                {perm.label}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {errors.permissions && (
                <p className="mt-2 text-xs font-semibold text-red-600">
                  {errors.permissions.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div>
              <p className="text-sm font-bold text-slate-900">وضعیت حساب مدیر</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {isSelf
                  ? "امکان غیرفعال کردن حساب فعلی خودتان وجود ندارد."
                  : "در صورت غیرفعال بودن، مدیر اجازه ورود به پنل و سایت را نخواهد داشت."}
              </p>
            </div>
            <Controller
              control={control}
              name="isActive"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  disabled={isSelf}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              انصراف
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-accent hover:bg-orange-700 text-white text-sm font-bold"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              {isEditing ? "ذخیره تغییرات مدیر" : "ایجاد حساب مدیر"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
