"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/lib/query-keys";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/store/use-auth-store";

export function useRegister() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => authService.register(payload),
    onSuccess: (data) => {
      setAuth(data.user, data.token);
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profile });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.my });
      toast.success("ثبت‌نام با موفقیت انجام شد! خوش آمدید.");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ثبت‌نام حساب کاربری");
    },
  });
}

export function useLogin() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => authService.login(payload),
    onSuccess: (data) => {
      setAuth(data.user, data.token);
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profile });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.my });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      toast.success("خوش آمدید! با موفقیت وارد حساب کاربری شدید.");
    },
    onError: (err) => {
      toast.error(err?.message || "ورود ناموفق بود");
    },
  });
}

export function useAdminRequestOtp() {
  return useMutation({
    mutationFn: (payload) => authService.adminRequestOtp(payload),
    onSuccess: (data) => {
      toast.success(data?.message || "کد تایید به شماره موبایل مدیر ارسال شد");
    },
    onError: (err) => {
      toast.error(err?.message || "ارسال کد تایید مدیر ناموفق بود");
    },
  });
}

export function useAdminVerifyOtp() {
  return useMutation({
    mutationFn: (payload) => authService.adminVerifyOtp(payload),
    onSuccess: () => {
      toast.success("کد تایید شد. نام کاربری و رمز عبور را وارد کنید.");
    },
    onError: (err) => {
      toast.error(err?.message || "کد تایید نامعتبر است");
    },
  });
}

export function useAdminLogin() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => authService.adminLogin(payload),
    onSuccess: (data) => {
      setAuth(data.user, data.token);
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profile });
      toast.success("خوش آمدید! وارد پنل مدیریت شدید.");
    },
    onError: (err) => {
      toast.error(err?.message || "ورود به پنل مدیریت ناموفق بود");
    },
  });
}

export function useRequestOtp() {
  const setPendingOtp = useAuthStore((s) => s.setPendingOtp);

  return useMutation({
    mutationFn: ({ phone, redirectPath }) =>
      authService.requestOtp({ phone }).then((res) => ({ ...res, redirectPath })),
    onSuccess: (data) => {
      setPendingOtp(data.phone, data.expiresIn || 120, data.redirectPath);
      if (data.mockOtpCode) {
        toast.info(`کد تایید آزمایشی شما: ${data.mockOtpCode}`, {
          description: "در حالت آزمایشی می‌توانید از کد ۱۲۳۴۵ برای ورود استفاده کنید.",
          duration: 8000,
        });
      } else {
        toast.success(data.message || "کد تایید ارسال شد");
      }
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ارسال کد تایید");
    },
  });
}

export function useVerifyOtp() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ phone, code }) => authService.verifyOtp({ phone, code }),
    onSuccess: (data) => {
      setAuth(data.user, data.token);
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profile });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.my });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      toast.success("خوش آمدید! ورود شما با موفقیت انجام شد.");
    },
    onError: (err) => {
      toast.error(err?.message || "کد تایید واردشده معتبر نیست");
    },
  });
}

export function useProfile() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: queryKeys.user.profile,
    queryFn: () => authService.getProfile(),
    enabled: isAuthenticated,
  });
}

export function useUpdateProfile() {
  const updateUser = useAuthStore((s) => s.updateUser);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => authService.updateProfile(payload),
    onSuccess: (updatedUser) => {
      updateUser(updatedUser);
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profile });
      toast.success("مشخصات کاربری و نشانی شما ذخیره شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در بروزرسانی پروفایل");
    },
  });
}

export function useAddresses() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: queryKeys.user.addresses,
    queryFn: () => authService.getAddresses(),
    enabled: isAuthenticated,
  });
}

export function useAddAddress() {
  const updateUser = useAuthStore((s) => s.updateUser);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => authService.addAddress(payload),
    onSuccess: (data) => {
      if (data?.user) updateUser(data.user);
      queryClient.invalidateQueries({ queryKey: queryKeys.user.addresses });
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profile });
      toast.success("آدرس جدید با موفقیت ذخیره شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ثبت آدرس جدید");
    },
  });
}

export function useUpdateAddress() {
  const updateUser = useAuthStore((s) => s.updateUser);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }) => authService.updateAddress(id, payload),
    onSuccess: (data) => {
      if (data?.user) updateUser(data.user);
      queryClient.invalidateQueries({ queryKey: queryKeys.user.addresses });
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profile });
      toast.success("آدرس با موفقیت ویرایش شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ویرایش آدرس");
    },
  });
}

export function useDeleteAddress() {
  const updateUser = useAuthStore((s) => s.updateUser);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => authService.deleteAddress(id),
    onSuccess: (data) => {
      if (data?.user) updateUser(data.user);
      queryClient.invalidateQueries({ queryKey: queryKeys.user.addresses });
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profile });
      toast.info("آدرس از دفترچه شما حذف شد");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در حذف آدرس");
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload) => authService.changePassword(payload),
    onSuccess: (data) => {
      toast.success(data?.message || "رمز عبور شما با موفقیت تغییر یافت");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در تغییر رمز عبور");
    },
  });
}

export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (payload) => authService.requestPasswordReset(payload),
    onSuccess: (data) => {
      if (data?.mockOtpCode) {
        toast.info(`کد بازیابی آزمایشی: ${data.mockOtpCode}`, {
          description: "در حالت آزمایشی می‌توانید از کد ۱۲۳۴۵ برای بازیابی رمز استفاده کنید.",
          duration: 8000,
        });
      } else {
        toast.success(data?.message || "کد بازیابی رمز عبور ارسال شد");
      }
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در ارسال کد بازیابی");
    },
  });
}

export function useVerifyPasswordResetOtp() {
  return useMutation({
    mutationFn: (payload) => authService.verifyPasswordResetOtp(payload),
    onSuccess: (data) => {
      toast.success(data?.message || "کد تایید شد؛ رمز عبور جدید را وارد کنید");
    },
    onError: (err) => {
      toast.error(err?.message || "کد تایید واردشده معتبر نیست");
    },
  });
}

export function useConfirmPasswordReset() {
  return useMutation({
    mutationFn: (payload) => authService.confirmPasswordReset(payload),
    onSuccess: (data) => {
      toast.success(data?.message || "رمز عبور حساب کاربری با موفقیت تغییر یافت");
    },
    onError: (err) => {
      toast.error(err?.message || "خطا در تغییر رمز عبور");
    },
  });
}
