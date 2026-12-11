"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUpdateProfile } from "@/hooks/queries/use-auth";

export function PersonalInfoSection({ user }) {
  const updateProfile = useUpdateProfile();
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const initRef = useRef(false);

  useEffect(() => {
    if (!user || initRef.current) return;
    initRef.current = true;
    setUsername(user.username || "");
    setFullName(user.fullName || "");
  }, [user]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanUsername = username.trim();
    if (cleanUsername.length < 3) {
      toast.error("نام کاربری باید حداقل ۳ کاراکتر باشد");
      return;
    }

    updateProfile.mutate({
      username: cleanUsername,
      fullName: fullName.trim() || cleanUsername,
    });
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="text-lg sm:text-xl font-black text-slate-900">
          ویرایش پروفایل
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          اطلاعات حساب کاربری خود را مدیریت کنید.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pi-username" className="text-xs font-bold">
              نام کاربری
            </Label>
            <Input
              id="pi-username"
              placeholder="نام کاربری خود را وارد کنید"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pi-fullname" className="text-xs font-bold">
              نام و نام خانوادگی
            </Label>
            <Input
              id="pi-fullname"
              placeholder="نام و نام خانوادگی"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pi-phone" className="text-xs font-bold">
              شماره موبایل
            </Label>
            <Input
              id="pi-phone"
              dir="ltr"
              disabled
              value={user?.phone || ""}
              className="text-right font-mono bg-slate-100 text-slate-600"
            />
            <p className="text-[11px] text-slate-500">
              برای تغییر شماره موبایل، ابتدا باید فرایند تأیید شماره انجام شود.
            </p>
          </div>

          <Button
            type="submit"
            variant="accent"
            disabled={updateProfile.isPending}
            className="gap-2 font-extrabold"
          >
            {updateProfile.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            <span>ذخیره تغییرات</span>
          </Button>
        </form>
      </div>
    </div>
  );
}
