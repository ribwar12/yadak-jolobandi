"use client";

import { useState } from "react";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useChangePassword } from "@/hooks/queries/use-auth";

export function SecuritySection() {
  const changePassword = useChangePassword();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!currentPassword) {
      setErrorMsg("رمز عبور فعلی خود را وارد کنید.");
      return;
    }
    if (newPassword.length < 8) {
      setErrorMsg("رمز عبور جدید باید حداقل ۸ کاراکتر باشد.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMsg("تکرار رمز عبور جدید با رمز جدید یکسان نیست.");
      return;
    }

    setErrorMsg("");
    changePassword.mutate(
      { currentPassword, newPassword, confirmNewPassword },
      {
        onSuccess: () => {
          setCurrentPassword("");
          setNewPassword("");
          setConfirmNewPassword("");
        },
        onError: (err) => {
          setErrorMsg(err?.message || "تغییر رمز عبور ناموفق بود.");
        },
      }
    );
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="text-lg sm:text-xl font-black text-slate-900">
          امنیت حساب
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          مدیریت رمز عبور و امنیت حساب کاربری
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm max-w-2xl space-y-5">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-black text-slate-900">
              تغییر رمز عبور
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              برای تغییر رمز عبور، رمز فعلی و رمز جدید خود را وارد کنید.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-accent shrink-0"
          >
            {showPasswords ? (
              <>
                <EyeOff className="h-4 w-4" />
                <span>مخفی کردن</span>
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" />
                <span>نمایش رمزها</span>
              </>
            )}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="sec-current" className="text-xs font-bold">
              رمز عبور فعلی
            </Label>
            <Input
              id="sec-current"
              type={showPasswords ? "text" : "password"}
              dir="ltr"
              placeholder="رمز فعلی خود را وارد کنید"
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              className="text-right"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sec-new" className="text-xs font-bold">
              رمز عبور جدید
            </Label>
            <Input
              id="sec-new"
              type={showPasswords ? "text" : "password"}
              dir="ltr"
              placeholder="حداقل ۸ کاراکتر"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              className="text-right"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sec-confirm" className="text-xs font-bold">
              تکرار رمز عبور جدید
            </Label>
            <Input
              id="sec-confirm"
              type={showPasswords ? "text" : "password"}
              dir="ltr"
              placeholder="رمز جدید را دوباره وارد کنید"
              value={confirmNewPassword}
              onChange={(e) => {
                setConfirmNewPassword(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              className="text-right"
            />
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600"
            >
              {errorMsg}
            </p>
          )}

          <Button
            type="submit"
            variant="accent"
            disabled={changePassword.isPending}
            className="gap-2 font-extrabold"
          >
            {changePassword.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            <span>تغییر رمز عبور</span>
          </Button>
        </form>
      </div>
    </div>
  );
}
