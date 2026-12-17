"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, MapPin, Phone, Search, Users } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAdminCustomers } from "@/hooks/queries/use-admin";
import { useAdminHref } from "@/hooks/use-admin-host";
import { formatPersianDate, ORDER_STATUS_META } from "@/lib/order-status";
import { cn, formatNumber, formatPrice } from "@/lib/utils";

export function CustomersView() {
  const adminHref = useAdminHref();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const { data, isLoading } = useAdminCustomers({
    q: q.trim() || undefined,
    role: role !== "all" ? role : undefined,
  });

  const customers = data?.items || [];

  return (
    <div className="space-y-4">
      <Card className="bg-white p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="جستجو با نام مشتری، نام کاربری یا شماره موبایل..."
              className="pr-9 h-10 text-sm"
            />
          </div>

          <Select value={role} onValueChange={setRole}>
            <SelectTrigger className="h-10 text-sm">
              <SelectValue placeholder="همه نقش‌ها" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه کاربران</SelectItem>
              <SelectItem value="customer">مشتریان</SelectItem>
              <SelectItem value="admin">مدیران</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="bg-white overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : customers.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Users}
              title="کاربری با این مشخصات یافت نشد"
              description="عبارت جستجو یا فیلتر نقش را تغییر دهید."
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>نام و نام کاربری</TableHead>
                <TableHead>شماره موبایل</TableHead>
                <TableHead>نقش</TableHead>
                <TableHead>تعداد سفارش</TableHead>
                <TableHead>مجموع خرید</TableHead>
                <TableHead>تاریخ عضویت</TableHead>
                <TableHead className="text-left">پرونده</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="text-sm font-medium text-slate-900">
                      {user.fullName || user.username || "کاربر بدون نام"}
                    </div>
                    {user.username && (
                      <div className="text-xs font-mono text-slate-400 mt-0.5">
                        @{user.username}
                      </div>
                    )}
                  </TableCell>
                  <TableCell dir="ltr" className="text-right font-mono text-sm text-slate-700">
                    {user.phone}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={user.role === "admin" ? "accent" : "secondary"}
                      className="text-xs"
                    >
                      {user.role === "admin" ? "مدیر" : "مشتری"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm font-medium tabular-nums">
                    {formatNumber(user.orderCount || 0)} سفارش
                  </TableCell>
                  <TableCell className="text-sm font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatPrice(user.totalSpent || 0)}
                  </TableCell>
                  <TableCell className="text-sm text-slate-500">
                    {formatPersianDate(user.createdAt, false)}
                  </TableCell>
                  <TableCell className="text-left">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedCustomer(user)}
                      className="h-9 text-xs sm:text-sm font-medium gap-1.5"
                    >
                      <Eye className="h-4 w-4" />
                      <span>مشاهده</span>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Sheet
        open={Boolean(selectedCustomer)}
        onOpenChange={(open) => !open && setSelectedCustomer(null)}
      >
        <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto">
          {selectedCustomer && (
            <>
              <SheetHeader className="border-b border-slate-200 pb-4">
                <SheetTitle className="text-lg font-semibold text-slate-900 pl-8">
                  {selectedCustomer.fullName || selectedCustomer.username || "پرونده کاربر"}
                </SheetTitle>
                <SheetDescription className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4" />
                  <span dir="ltr" className="font-mono">
                    {selectedCustomer.phone}
                  </span>
                </SheetDescription>
              </SheetHeader>

              <div className="mt-5 space-y-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-xs font-medium text-slate-500">تعداد سفارش‌ها</p>
                    <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                      {formatNumber(selectedCustomer.orderCount || 0)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-xs font-medium text-slate-500">مجموع خرید موفق</p>
                    <p className="mt-1 text-lg font-semibold text-emerald-700 tabular-nums">
                      {formatPrice(selectedCustomer.totalSpent || 0)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-slate-900">آدرس‌های ثبت‌شده</h3>
                  {Array.isArray(selectedCustomer.addresses) &&
                  selectedCustomer.addresses.length > 0 ? (
                    selectedCustomer.addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="rounded-xl border border-slate-200 p-3.5 text-sm space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-slate-900">{addr.title}</span>
                          {addr.isDefault && (
                            <Badge variant="secondary" className="text-xs">
                              پیش‌فرض
                            </Badge>
                          )}
                        </div>
                        <p className="flex items-start gap-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                          <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-slate-400" />
                          <span>
                            {addr.province}، {addr.city} — {addr.address}
                          </span>
                        </p>
                      </div>
                    ))
                  ) : selectedCustomer.address ? (
                    <div className="rounded-xl border border-slate-200 p-3.5 text-sm text-slate-600">
                      {selectedCustomer.province}، {selectedCustomer.city} —{" "}
                      {selectedCustomer.address}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">آدرسی ثبت نشده است.</p>
                  )}
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-slate-900">تاریخچه سفارش‌ها</h3>
                  {(selectedCustomer.orders || []).length === 0 ? (
                    <p className="text-sm text-slate-500">تاکنون سفارشی ثبت نشده است.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {selectedCustomer.orders.map((order) => {
                        const meta =
                          ORDER_STATUS_META[order.status] || ORDER_STATUS_META.processing;
                        return (
                          <Link
                            key={order.id}
                            href={adminHref(`/admin/orders?orderId=${encodeURIComponent(order.id)}`)}
                            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50 transition-colors"
                          >
                            <div>
                              <p className="font-mono text-sm font-semibold text-slate-900">
                                {order.id}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {formatPersianDate(order.createdAt, false)}
                              </p>
                            </div>
                            <div className="text-left space-y-1">
                              <p className="text-sm font-semibold text-slate-900 tabular-nums">
                                {formatPrice(order.payableAmount)}
                              </p>
                              <Badge className={cn("border text-xs", meta.badgeClass)}>
                                {meta.label}
                              </Badge>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
