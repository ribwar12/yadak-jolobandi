"use client";

import { useState } from "react";
import { History, Search } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAdminAuditLogs } from "@/hooks/queries/use-admin";
import { getAdminRoleMeta } from "@/lib/admin-permissions";
import { formatPersianDate } from "@/lib/order-status";
import { cn } from "@/lib/utils";

const ENTITY_OPTIONS = [
  { key: "all", label: "همه بخش‌ها" },
  { key: "product", label: "محصولات و قیمت‌گذاری" },
  { key: "order", label: "سفارش‌ها" },
  { key: "discount", label: "تخفیف‌ها و کمپین" },
  { key: "review", label: "نظرات مشتریان" },
  { key: "banner", label: "بنرها" },
  { key: "post", label: "مقالات" },
  { key: "customer", label: "مشتریان B2B" },
  { key: "admin", label: "مدیران و دسترسی" },
  { key: "settings", label: "تنظیمات و نوسان بازار" },
];

const ACTION_META = {
  create: { label: "ایجاد", variant: "success" },
  update: { label: "ویرایش", variant: "secondary" },
  bulk_update: { label: "ویرایش گروهی", variant: "warning" },
  campaign: { label: "کمپین تخفیف", variant: "accent" },
  delete: { label: "حذف", variant: "destructive" },
};

export function AuditLogsView() {
  const [q, setQ] = useState("");
  const [entity, setEntity] = useState("all");

  const { data, isLoading } = useAdminAuditLogs({
    q: q.trim() || undefined,
    entity: entity !== "all" ? entity : undefined,
  });

  const logs = data?.items || [];

  return (
    <div className="space-y-4">
      <Card className="bg-white p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="جستجو در نام مدیر، شرح تغییر یا شناسه رکورد..."
              className="pr-9 h-10 text-sm"
            />
          </div>

          <Select value={entity} onValueChange={setEntity}>
            <SelectTrigger className="h-10 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ENTITY_OPTIONS.map((opt) => (
                <SelectItem key={opt.key} value={opt.key}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="bg-white overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={History}
              title="رویدادی یافت نشد"
              description="لاگ فعالیتی مطابق با فیلتر انتخابی ثبت نشده است."
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>زمان ثبت</TableHead>
                <TableHead>مدیر اقدام‌کننده</TableHead>
                <TableHead>نوع عملیات</TableHead>
                <TableHead>شرح تغییر انجام‌شده</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => {
                const roleMeta = getAdminRoleMeta(log.adminRole);
                const actionMeta = ACTION_META[log.action] || {
                  label: log.action,
                  variant: "secondary",
                };

                return (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                      {formatPersianDate(log.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-bold text-slate-900">
                        {log.adminName}
                      </div>
                      <Badge
                        className={cn("mt-1 border text-xs", roleMeta.badgeClass)}
                      >
                        {roleMeta.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={actionMeta.variant} className="text-xs">
                        {actionMeta.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-semibold text-slate-800 leading-relaxed">
                        {log.summary}
                      </p>
                      {log.entityId && (
                        <p className="text-xs font-mono text-slate-400 mt-0.5">
                          شناسه: {log.entityId}
                        </p>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
