"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Loader2,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  useAdminAdmins,
  useDeleteAdmin,
  useUpdateAdmin,
} from "@/hooks/queries/use-admin";
import {
  ADMIN_PERMISSIONS,
  ADMIN_ROLE_PRESETS,
  getAdminRoleMeta,
} from "@/lib/admin-permissions";
import { formatPersianDate } from "@/lib/order-status";
import { cn, formatNumber } from "@/lib/utils";
import { useAuthStore } from "@/store/use-auth-store";
import { AdminFormDialog } from "./admin-form-dialog";

const PERMISSION_LABELS = Object.fromEntries(
  ADMIN_PERMISSIONS.map((p) => [p.key, p.label])
);

export function AdminsManagerView() {
  const currentUser = useAuthStore((s) => s.user);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [dialogState, setDialogState] = useState({ open: false, item: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading } = useAdminAdmins({
    q: q.trim() || undefined,
    adminRole: roleFilter !== "all" ? roleFilter : undefined,
  });

  const updateAdmin = useUpdateAdmin();
  const deleteAdmin = useDeleteAdmin();

  const admins = data?.items || [];
  const summary = data?.summary || { total: 0, active: 0, superAdmins: 0 };

  const handleToggleActive = (admin, checked) => {
    updateAdmin.mutate({
      id: admin.id,
      payload: { isActive: checked },
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteAdmin.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-white">
          <CardContent className="p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-500">کل مدیران سیستم</p>
              <p className="mt-1.5 text-2xl font-black text-slate-900 tabular-nums">
                {formatNumber(summary.total)} نفر
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-500">حساب‌های فعال</p>
              <p className="mt-1.5 text-2xl font-black text-emerald-700 tabular-nums">
                {formatNumber(summary.active)} نفر
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-500">مدیران ارشد (دسترسی کامل)</p>
              <p className="mt-1.5 text-2xl font-black text-orange-600 tabular-nums">
                {formatNumber(summary.superAdmins)} نفر
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 text-accent">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-white p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="جستجو با نام، نام کاربری یا موبایل مدیر..."
                className="pr-9 h-10 text-sm"
              />
            </div>

            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="h-10 text-sm">
                <SelectValue placeholder="همه نقش‌ها" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">همه نقش‌های مدیریتی</SelectItem>
                {Object.values(ADMIN_ROLE_PRESETS).map((preset) => (
                  <SelectItem key={preset.key} value={preset.key}>
                    {preset.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            type="button"
            onClick={() => setDialogState({ open: true, item: null })}
            className="h-10 bg-accent hover:bg-orange-700 text-white text-sm font-bold gap-2 shrink-0"
          >
            <UserPlus className="h-4 w-4" />
            <span>افزودن مدیر جدید</span>
          </Button>
        </div>
      </Card>

      <Card className="bg-white overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : admins.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={ShieldCheck}
              title="مدیری با این فیلتر یافت نشد"
              description="عبارت جستجو را تغییر دهید یا مدیر جدیدی تعریف کنید."
              actionLabel="افزودن مدیر جدید"
              onAction={() => setDialogState({ open: true, item: null })}
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>نام و نام کاربری</TableHead>
                <TableHead>شماره موبایل</TableHead>
                <TableHead>نقش مدیریتی</TableHead>
                <TableHead>بخش‌های مجاز</TableHead>
                <TableHead className="text-center">فعال</TableHead>
                <TableHead className="text-left">عملیات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {admins.map((admin) => {
                const isSelf = currentUser?.id === admin.id;
                const roleMeta = getAdminRoleMeta(admin.adminRole);
                const perms = Array.isArray(admin.permissions) ? admin.permissions : [];
                const isFullAccess =
                  admin.adminRole === "super_admin" ||
                  perms.length === ADMIN_PERMISSIONS.length;

                return (
                  <TableRow key={admin.id}>
                    <TableCell>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900">
                          {admin.fullName || admin.username}
                        </span>
                        {isSelf && (
                          <Badge variant="accent" className="text-xs">
                            حساب شما
                          </Badge>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono">@{admin.username || "—"}</span>
                        <span>•</span>
                        <span>عضویت: {formatPersianDate(admin.createdAt, false)}</span>
                      </div>
                    </TableCell>

                    <TableCell
                      dir="ltr"
                      className="text-right font-mono text-sm text-slate-700"
                    >
                      {admin.phone}
                    </TableCell>

                    <TableCell>
                      <Badge className={cn("border text-xs", roleMeta.badgeClass)}>
                        {roleMeta.label}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      {isFullAccess ? (
                        <Badge variant="success" className="text-xs">
                          دسترسی کامل ({formatNumber(ADMIN_PERMISSIONS.length)} بخش)
                        </Badge>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 max-w-md">
                          {perms.slice(0, 3).map((key) => (
                            <Badge key={key} variant="secondary" className="text-xs">
                              {PERMISSION_LABELS[key] || key}
                            </Badge>
                          ))}
                          {perms.length > 3 && (
                            <Badge variant="outline" className="text-xs tabular-nums">
                              +{formatNumber(perms.length - 3)} مورد دیگر
                            </Badge>
                          )}
                        </div>
                      )}
                    </TableCell>

                    <TableCell className="text-center">
                      <Switch
                        checked={admin.isActive !== false}
                        disabled={isSelf || updateAdmin.isPending}
                        onCheckedChange={(checked) => handleToggleActive(admin, checked)}
                        aria-label={`وضعیت فعال بودن ${admin.fullName}`}
                      />
                    </TableCell>

                    <TableCell className="text-left">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-8 w-8"
                          onClick={() => setDialogState({ open: true, item: admin })}
                          title="ویرایش و تغییر دسترسی‌ها"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          disabled={isSelf}
                          className="h-8 w-8 text-red-600 hover:bg-red-50 disabled:opacity-40"
                          onClick={() => setDeleteTarget(admin)}
                          title={isSelf ? "حساب خودتان قابل حذف نیست" : "حذف مدیر"}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      <AdminFormDialog
        open={dialogState.open}
        onOpenChange={(open) => setDialogState((s) => ({ ...s, open }))}
        admin={dialogState.item}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>حذف حساب مدیریتی</DialogTitle>
            <DialogDescription className="pt-2 text-sm">
              آیا از حذف حساب «{deleteTarget?.fullName || deleteTarget?.username}» مطمئن
              هستید؟ پس از حذف، دسترسی این کاربر به پنل مدیریت فوراً قطع می‌شود.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteAdmin.isPending}
            >
              انصراف
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteAdmin.isPending}
            >
              {deleteAdmin.isPending && (
                <Loader2 className="h-4 w-4 animate-spin ml-2" />
              )}
              حذف نهایی مدیر
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
