import { Suspense } from "react";
import { ForgotPasswordView } from "@/components/auth/forgot-password-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = {
  title: "بازیابی رمز عبور | یدک‌جلوبندی",
  description:
    "بازیابی رمز عبور حساب کاربری فروشگاه تخصصی یدک‌جلوبندی با کد تایید پیامکی.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={<Skeleton className="h-[380px] w-full rounded-xl" />}
    >
      <ForgotPasswordView />
    </Suspense>
  );
}
