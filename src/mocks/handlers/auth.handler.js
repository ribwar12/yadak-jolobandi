import { hasAdminPermission, hasAnyAdminPermission } from "@/lib/admin-permissions";
import { ApiError } from "@/lib/api-error";
import { toEnglishDigits } from "@/lib/utils";
import { getCollection, setCollection } from "../storage";

function sanitizeUser(user) {
  if (!user) return null;
  const { password: _password, ...safeUser } = user;
  return safeUser;
}

function getNormalizedAddresses(user) {
  if (Array.isArray(user.addresses) && user.addresses.length > 0) {
    return user.addresses;
  }
  if (user.address) {
    return [
      {
        id: `addr_legacy_${user.id}`,
        title: "آدرس پیش‌فرض",
        recipientName: user.fullName || user.username || "",
        phone: user.phone || "",
        province: user.province || "تهران",
        city: user.city || "تهران",
        postalCode: user.postalCode || "",
        address: user.address,
        isDefault: true,
      },
    ];
  }
  return [];
}

function syncDefaultAddressToUser(user) {
  const list = Array.isArray(user.addresses) ? user.addresses : [];
  const def = list.find((a) => a.isDefault) || list[0] || null;
  if (!def) {
    return {
      ...user,
      province: "",
      city: "",
      address: "",
      postalCode: "",
    };
  }
  return {
    ...user,
    province: def.province || user.province || "",
    city: def.city || user.city || "",
    address: def.address || user.address || "",
    postalCode: def.postalCode || user.postalCode || "",
  };
}

export function getUserFromToken(token) {
  if (!token || typeof token !== "string") return null;
  const userId = token.replace(/^Bearer\s+/i, "").replace(/^mock_jwt_/, "");
  const users = getCollection("users") || [];
  return sanitizeUser(users.find((u) => u.id === userId) || null);
}

export function requireAuth(token, requiredRole = null) {
  const user = getUserFromToken(token);
  if (!user) {
    throw new ApiError({
      status: 401,
      code: "UNAUTHORIZED",
      message: "نشست کاربری شما منقضی شده است؛ لطفاً دوباره وارد شوید",
    });
  }
  if (user.isActive === false) {
    throw new ApiError({
      status: 403,
      code: "ACCOUNT_DISABLED",
      message: "حساب کاربری شما غیرفعال شده است",
    });
  }
  if (requiredRole && user.role !== requiredRole && user.role !== "admin") {
    throw new ApiError({
      status: 403,
      code: "FORBIDDEN",
      message: "شما دسترسی لازم برای انجام این عملیات را ندارید",
    });
  }
  return user;
}

export function requireAdminPermission(token, permission) {
  const user = requireAuth(token, "admin");
  if (!hasAdminPermission(user, permission)) {
    throw new ApiError({
      status: 403,
      code: "FORBIDDEN",
      message: "سطح دسترسی حساب شما برای این بخش کافی نیست",
    });
  }
  return user;
}

export function requireAnyAdminPermission(token, permissions = []) {
  const user = requireAuth(token, "admin");
  if (!hasAnyAdminPermission(user, permissions)) {
    throw new ApiError({
      status: 403,
      code: "FORBIDDEN",
      message: "سطح دسترسی حساب شما برای این بخش کافی نیست",
    });
  }
  return user;
}

export const authHandlers = {
  register(body = {}) {
    const username = (body.username || "").toString().trim();
    const phone = toEnglishDigits(body.phone || "").trim();
    const password = (body.password || "").toString();
    const confirmPassword = (body.confirmPassword || "").toString();

    if (username.length < 3) {
      throw new ApiError({
        status: 400,
        code: "INVALID_USERNAME",
        message: "نام کاربری باید حداقل ۳ کاراکتر باشد",
      });
    }

    if (!/^09\d{9}$/.test(phone)) {
      throw new ApiError({
        status: 400,
        code: "INVALID_PHONE",
        message: "شماره موبایل واردشده معتبر نیست",
      });
    }

    if (password.length < 6) {
      throw new ApiError({
        status: 400,
        code: "WEAK_PASSWORD",
        message: "رمز عبور باید حداقل ۶ کاراکتر باشد",
      });
    }

    if (password !== confirmPassword) {
      throw new ApiError({
        status: 400,
        code: "PASSWORD_MISMATCH",
        message: "رمز عبور و تکرار آن یکسان نیستند",
      });
    }

    const users = getCollection("users") || [];
    const duplicate = users.find(
      (u) =>
        u.phone === phone ||
        (u.username && u.username.toLowerCase() === username.toLowerCase())
    );

    if (duplicate) {
      throw new ApiError({
        status: 409,
        code: "USER_EXISTS",
        message: "این نام کاربری یا شماره موبایل قبلاً ثبت شده است",
      });
    }

    const newUser = {
      id: `user_${Date.now()}`,
      username,
      fullName: username,
      phone,
      phoneVerified: false,
      password,
      role: "customer",
      province: "",
      city: "",
      address: "",
      postalCode: "",
      addresses: [],
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    setCollection("users", users);

    return {
      token: `mock_jwt_${newUser.id}`,
      user: sanitizeUser(newUser),
    };
  },

  login(body = {}) {
    const username = (body.username || "").toString().trim();
    const phone = toEnglishDigits(body.phone || "").trim();
    const password = (body.password || "").toString();

    if (!username || !password || !/^09\d{9}$/.test(phone)) {
      throw new ApiError({
        status: 400,
        code: "INVALID_CREDENTIALS_FORMAT",
        message: "لطفاً نام کاربری، شماره موبایل معتبر و رمز عبور را وارد کنید",
      });
    }

    const users = getCollection("users") || [];
    const matched = users.find(
      (u) =>
        u.phone === phone &&
        (u.username || "").toLowerCase() === username.toLowerCase() &&
        u.password === password
    );

    if (!matched) {
      throw new ApiError({
        status: 401,
        code: "INVALID_CREDENTIALS",
        message: "نام کاربری، شماره موبایل یا رمز عبور اشتباه است",
      });
    }

    if (matched.isActive === false) {
      throw new ApiError({
        status: 403,
        code: "ACCOUNT_DISABLED",
        message: "این حساب مدیریتی غیرفعال شده است؛ با مدیر ارشد تماس بگیرید",
      });
    }

    return {
      token: `mock_jwt_${matched.id}`,
      user: sanitizeUser(matched),
    };
  },

  findActiveAdminByPhone(phone) {
    if (!/^09\d{9}$/.test(phone)) {
      throw new ApiError({
        status: 400,
        code: "INVALID_PHONE",
        message: "شماره موبایل واردشده معتبر نیست",
      });
    }

    const users = getCollection("users") || [];
    const matched = users.find((u) => u.phone === phone);

    if (!matched || matched.role !== "admin") {
      throw new ApiError({
        status: 403,
        code: "ADMIN_ONLY",
        message: "حساب مدیریتی فعالی با این شماره موبایل یافت نشد",
      });
    }

    if (matched.isActive === false) {
      throw new ApiError({
        status: 403,
        code: "ACCOUNT_DISABLED",
        message: "این حساب مدیریتی غیرفعال شده است؛ با مدیر ارشد تماس بگیرید",
      });
    }

    return matched;
  },

  adminRequestOtp(body = {}) {
    const phone = toEnglishDigits(body.phone || "").trim();
    this.findActiveAdminByPhone(phone);

    return {
      phone,
      expiresIn: 120,
      mockOtpCode: "12345",
      message: "کد تایید ۵ رقمی به شماره موبایل مدیر ارسال شد",
    };
  },

  adminVerifyOtp(body = {}) {
    const phone = toEnglishDigits(body.phone || "").trim();
    const code = toEnglishDigits(body.code || "").trim();
    const admin = this.findActiveAdminByPhone(phone);

    if (code !== "12345") {
      throw new ApiError({
        status: 400,
        code: "INVALID_OTP",
        message: "کد تایید واردشده نادرست است (کد آزمایشی: ۱۲۳۴۵)",
      });
    }

    return {
      verified: true,
      phone,
      otpVerificationToken: `mock_admin_otp_${admin.id}_${phone}`,
      expiresIn: 300,
      message: "کد تایید با موفقیت تایید شد",
    };
  },

  adminLogin(body = {}) {
    const phone = toEnglishDigits(body.phone || "").trim();
    const otpToken = (body.otpVerificationToken || "").toString().trim();

    if (!otpToken) {
      throw new ApiError({
        status: 401,
        code: "OTP_VERIFICATION_REQUIRED",
        message: "ابتدا احراز هویت پیامکی را تکمیل کنید",
      });
    }

    const result = this.login(body);
    if (result.user?.role !== "admin") {
      throw new ApiError({
        status: 403,
        code: "ADMIN_ONLY",
        message: "این حساب دسترسی ورود به پنل مدیریت را ندارد",
      });
    }

    if (otpToken !== `mock_admin_otp_${result.user.id}_${phone}`) {
      throw new ApiError({
        status: 401,
        code: "INVALID_OTP_TOKEN",
        message: "توکن تایید پیامکی با شماره یا حساب مدیر همخوانی ندارد؛ لطفاً مجدداً کد بگیرید",
      });
    }

    return result;
  },

  requestOtp(body = {}) {
    const phone = toEnglishDigits(body.phone || "").trim();
    if (!/^09\d{9}$/.test(phone)) {
      throw new ApiError({
        status: 400,
        code: "INVALID_PHONE",
        message: "شماره موبایل واردشده معتبر نیست",
      });
    }

    return {
      phone,
      expiresIn: 120,
      mockOtpCode: "12345",
      message: "کد تایید ۵ رقمی به شماره همراه شما ارسال شد",
    };
  },

  verifyOtp(body = {}) {
    const phone = toEnglishDigits(body.phone || "").trim();
    const code = toEnglishDigits(body.code || "").trim();

    if (!/^09\d{9}$/.test(phone)) {
      throw new ApiError({
        status: 400,
        code: "INVALID_PHONE",
        message: "شماره موبایل نامعتبر است",
      });
    }

    if (code !== "12345") {
      throw new ApiError({
        status: 400,
        code: "INVALID_OTP",
        message: "کد تایید واردشده نادرست است (کد آزمایشی: ۱۲۳۴۵)",
      });
    }

    const users = getCollection("users") || [];
    let user = users.find((u) => u.phone === phone);

    if (!user) {
      user = {
        id: phone === "09120000000" ? "user_admin_1" : `user_${Date.now()}`,
        fullName: phone === "09120000000" ? "مدیر فنی یدک‌جلوبندی" : "",
        phone,
        role: phone === "09120000000" ? "admin" : "customer",
        ...(phone === "09120000000" ? { adminRole: "super_admin" } : {}),
        province: "",
        city: "",
        address: "",
        postalCode: "",
        createdAt: new Date().toISOString(),
      };
      users.push(user);
      setCollection("users", users);
    }

    if (user.isActive === false) {
      throw new ApiError({
        status: 403,
        code: "ACCOUNT_DISABLED",
        message: "این حساب کاربری غیرفعال شده است",
      });
    }

    const token = `mock_jwt_${user.id}`;
    return {
      token,
      user: sanitizeUser(user),
    };
  },

  requestPasswordReset(body = {}) {
    const phone = toEnglishDigits(body.phone || "").trim();
    if (!/^09\d{9}$/.test(phone)) {
      throw new ApiError({
        status: 400,
        code: "INVALID_PHONE",
        message: "شماره موبایل واردشده معتبر نیست",
      });
    }

    const users = getCollection("users") || [];
    const user = users.find((u) => u.phone === phone);

    if (!user) {
      throw new ApiError({
        status: 404,
        code: "USER_NOT_FOUND",
        message: "حساب کاربری با این شماره موبایل یافت نشد",
      });
    }

    if (user.isActive === false) {
      throw new ApiError({
        status: 403,
        code: "ACCOUNT_DISABLED",
        message: "این حساب کاربری غیرفعال شده است",
      });
    }

    return {
      phone,
      expiresIn: 120,
      mockOtpCode: "12345",
      message: "کد بازیابی رمز عبور به شماره موبایل شما ارسال شد",
    };
  },

  verifyPasswordResetOtp(body = {}) {
    const phone = toEnglishDigits(body.phone || "").trim();
    const code = toEnglishDigits(body.code || "").trim();

    if (!/^09\d{9}$/.test(phone)) {
      throw new ApiError({
        status: 400,
        code: "INVALID_PHONE",
        message: "شماره موبایل واردشده معتبر نیست",
      });
    }

    const users = getCollection("users") || [];
    const user = users.find((u) => u.phone === phone);

    if (!user) {
      throw new ApiError({
        status: 404,
        code: "USER_NOT_FOUND",
        message: "حساب کاربری با این شماره موبایل یافت نشد",
      });
    }

    if (user.isActive === false) {
      throw new ApiError({
        status: 403,
        code: "ACCOUNT_DISABLED",
        message: "این حساب کاربری غیرفعال شده است",
      });
    }

    if (code !== "12345") {
      throw new ApiError({
        status: 400,
        code: "INVALID_OTP",
        message: "کد تایید واردشده نادرست است (کد آزمایشی: ۱۲۳۴۵)",
      });
    }

    return {
      verified: true,
      phone,
      resetToken: `mock_reset_${user.id}_${phone}`,
      expiresIn: 300,
      message: "کد تایید شد؛ رمز عبور جدید را وارد کنید",
    };
  },

  confirmPasswordReset(body = {}) {
    const phone = toEnglishDigits(body.phone || "").trim();
    const resetToken = (body.resetToken || "").toString().trim();
    const newPassword = (body.newPassword || "").toString();
    const confirmNewPassword = (body.confirmNewPassword || "").toString();

    if (!/^09\d{9}$/.test(phone)) {
      throw new ApiError({
        status: 400,
        code: "INVALID_PHONE",
        message: "شماره موبایل واردشده معتبر نیست",
      });
    }

    const users = getCollection("users") || [];
    const idx = users.findIndex((u) => u.phone === phone);

    if (idx === -1) {
      throw new ApiError({
        status: 404,
        code: "USER_NOT_FOUND",
        message: "حساب کاربری با این شماره موبایل یافت نشد",
      });
    }

    const user = users[idx];
    if (user.isActive === false) {
      throw new ApiError({
        status: 403,
        code: "ACCOUNT_DISABLED",
        message: "این حساب کاربری غیرفعال شده است",
      });
    }

    if (!resetToken || resetToken !== `mock_reset_${user.id}_${phone}`) {
      throw new ApiError({
        status: 401,
        code: "INVALID_RESET_TOKEN",
        message: "توکن بازیابی رمز عبور نامعتبر یا منقضی شده است؛ لطفاً مجدداً کد بگیرید",
      });
    }

    if (newPassword.length < 6) {
      throw new ApiError({
        status: 400,
        code: "WEAK_PASSWORD",
        message: "رمز عبور جدید باید حداقل ۶ کاراکتر باشد",
      });
    }

    if (newPassword !== confirmNewPassword) {
      throw new ApiError({
        status: 400,
        code: "PASSWORD_MISMATCH",
        message: "رمز عبور جدید و تکرار آن یکسان نیستند",
      });
    }

    users[idx] = { ...user, password: newPassword };
    setCollection("users", users);

    return {
      message: "رمز عبور حساب کاربری با موفقیت تغییر یافت",
    };
  },

  getMe(token) {
    return requireAuth(token);
  },

  updateMe(token, body = {}) {
    const currentUser = requireAuth(token);
    const users = getCollection("users") || [];
    const idx = users.findIndex((u) => u.id === currentUser.id);

    if (idx === -1) {
      throw new ApiError({
        status: 404,
        code: "USER_NOT_FOUND",
        message: "کاربر یافت نشد",
      });
    }

    let nextUsername = users[idx].username;
    if (body.username !== undefined) {
      const candidate = body.username.toString().trim();
      if (candidate.length < 3) {
        throw new ApiError({
          status: 400,
          code: "INVALID_USERNAME",
          message: "نام کاربری باید حداقل ۳ کاراکتر باشد",
        });
      }
      const duplicate = users.some(
        (u) =>
          u.id !== currentUser.id &&
          u.username &&
          u.username.toLowerCase() === candidate.toLowerCase()
      );
      if (duplicate) {
        throw new ApiError({
          status: 409,
          code: "USERNAME_EXISTS",
          message: "این نام کاربری قبلاً توسط کاربر دیگری انتخاب شده است",
        });
      }
      nextUsername = candidate;
    }

    const updated = {
      ...users[idx],
      username: nextUsername,
      fullName: body.fullName !== undefined ? body.fullName.trim() : users[idx].fullName,
      province: body.province !== undefined ? body.province.trim() : users[idx].province,
      city: body.city !== undefined ? body.city.trim() : users[idx].city,
      address: body.address !== undefined ? body.address.trim() : users[idx].address,
      postalCode:
        body.postalCode !== undefined
          ? toEnglishDigits(body.postalCode).trim()
          : users[idx].postalCode,
    };

    users[idx] = updated;
    setCollection("users", users);
    return sanitizeUser(updated);
  },

  getAddresses(token) {
    const currentUser = requireAuth(token);
    const users = getCollection("users") || [];
    const user = users.find((u) => u.id === currentUser.id);
    if (!user) return [];
    return getNormalizedAddresses(user);
  },

  addAddress(token, body = {}) {
    const currentUser = requireAuth(token);
    const users = getCollection("users") || [];
    const idx = users.findIndex((u) => u.id === currentUser.id);

    if (idx === -1) {
      throw new ApiError({ status: 404, code: "USER_NOT_FOUND", message: "کاربر یافت نشد" });
    }

    const title = (body.title || "").toString().trim();
    const recipientName = (body.recipientName || "").toString().trim();
    const phone = toEnglishDigits(body.phone || "").trim();
    const province = (body.province || "").toString().trim();
    const city = (body.city || "").toString().trim();
    const postalCode = toEnglishDigits(body.postalCode || "").trim();
    const address = (body.address || "").toString().trim();

    if (!title || !recipientName || !/^09\d{9}$/.test(phone) || !province || !city || !/^\d{10}$/.test(postalCode) || address.length < 5) {
      throw new ApiError({
        status: 400,
        code: "INVALID_ADDRESS",
        message: "لطفاً تمام فیلدهای آدرس (شامل موبایل معتبر و کد پستی ۱۰ رقمی) را کامل کنید",
      });
    }

    const existing = getNormalizedAddresses(users[idx]);
    const shouldBeDefault = existing.length === 0 || Boolean(body.isDefault);

    const newAddr = {
      id: `addr_${Date.now()}`,
      title,
      recipientName,
      phone,
      province,
      city,
      postalCode,
      address,
      isDefault: shouldBeDefault,
    };

    const nextAddresses = shouldBeDefault
      ? [newAddr, ...existing.map((a) => ({ ...a, isDefault: false }))]
      : [...existing, newAddr];

    const updatedUser = syncDefaultAddressToUser({
      ...users[idx],
      addresses: nextAddresses,
    });

    users[idx] = updatedUser;
    setCollection("users", users);

    return {
      address: newAddr,
      addresses: nextAddresses,
      user: sanitizeUser(updatedUser),
    };
  },

  updateAddress(token, addressId, body = {}) {
    const currentUser = requireAuth(token);
    const users = getCollection("users") || [];
    const idx = users.findIndex((u) => u.id === currentUser.id);

    if (idx === -1) {
      throw new ApiError({ status: 404, code: "USER_NOT_FOUND", message: "کاربر یافت نشد" });
    }

    const existing = getNormalizedAddresses(users[idx]);
    const target = existing.find((a) => a.id === addressId);

    if (!target) {
      throw new ApiError({ status: 404, code: "ADDRESS_NOT_FOUND", message: "آدرس مورد نظر یافت نشد" });
    }

    const phone = body.phone !== undefined ? toEnglishDigits(body.phone).trim() : target.phone;
    const postalCode = body.postalCode !== undefined ? toEnglishDigits(body.postalCode).trim() : target.postalCode;

    if (!/^09\d{9}$/.test(phone) || !/^\d{10}$/.test(postalCode)) {
      throw new ApiError({
        status: 400,
        code: "INVALID_ADDRESS",
        message: "شماره موبایل یا کد پستی ۱۰ رقمی معتبر نیست",
      });
    }

    const nextItem = {
      ...target,
      title: body.title !== undefined ? body.title.toString().trim() : target.title,
      recipientName: body.recipientName !== undefined ? body.recipientName.toString().trim() : target.recipientName,
      phone,
      province: body.province !== undefined ? body.province.toString().trim() : target.province,
      city: body.city !== undefined ? body.city.toString().trim() : target.city,
      postalCode,
      address: body.address !== undefined ? body.address.toString().trim() : target.address,
      isDefault: body.isDefault !== undefined ? Boolean(body.isDefault) : target.isDefault,
    };

    let nextAddresses = existing.map((a) => {
      if (a.id === addressId) return nextItem;
      return nextItem.isDefault ? { ...a, isDefault: false } : a;
    });

    if (!nextAddresses.some((a) => a.isDefault) && nextAddresses.length > 0) {
      nextAddresses[0] = { ...nextAddresses[0], isDefault: true };
    }

    const updatedUser = syncDefaultAddressToUser({
      ...users[idx],
      addresses: nextAddresses,
    });

    users[idx] = updatedUser;
    setCollection("users", users);

    return {
      address: nextItem,
      addresses: nextAddresses,
      user: sanitizeUser(updatedUser),
    };
  },

  deleteAddress(token, addressId) {
    const currentUser = requireAuth(token);
    const users = getCollection("users") || [];
    const idx = users.findIndex((u) => u.id === currentUser.id);

    if (idx === -1) {
      throw new ApiError({ status: 404, code: "USER_NOT_FOUND", message: "کاربر یافت نشد" });
    }

    const existing = getNormalizedAddresses(users[idx]);
    let nextAddresses = existing.filter((a) => a.id !== addressId);

    if (nextAddresses.length > 0 && !nextAddresses.some((a) => a.isDefault)) {
      nextAddresses[0] = { ...nextAddresses[0], isDefault: true };
    }

    const updatedUser = syncDefaultAddressToUser({
      ...users[idx],
      addresses: nextAddresses,
    });

    users[idx] = updatedUser;
    setCollection("users", users);

    return {
      addresses: nextAddresses,
      user: sanitizeUser(updatedUser),
    };
  },

  changePassword(token, body = {}) {
    const currentUser = requireAuth(token);
    const users = getCollection("users") || [];
    const idx = users.findIndex((u) => u.id === currentUser.id);

    if (idx === -1) {
      throw new ApiError({ status: 404, code: "USER_NOT_FOUND", message: "کاربر یافت نشد" });
    }

    const currentPassword = (body.currentPassword || "").toString();
    const newPassword = (body.newPassword || "").toString();
    const confirmNewPassword = (body.confirmNewPassword || "").toString();

    if (!currentPassword || users[idx].password !== currentPassword) {
      throw new ApiError({
        status: 400,
        code: "WRONG_PASSWORD",
        message: "رمز عبور فعلی واردشده صحیح نیست",
      });
    }

    if (newPassword.length < 8) {
      throw new ApiError({
        status: 400,
        code: "WEAK_PASSWORD",
        message: "رمز عبور جدید باید حداقل ۸ کاراکتر باشد",
      });
    }

    if (newPassword !== confirmNewPassword) {
      throw new ApiError({
        status: 400,
        code: "PASSWORD_MISMATCH",
        message: "تکرار رمز عبور جدید با رمز جدید مطابقت ندارد",
      });
    }

    users[idx] = { ...users[idx], password: newPassword };
    setCollection("users", users);

    return {
      message: "رمز عبور حساب کاربری با موفقیت تغییر یافت",
    };
  },
};
