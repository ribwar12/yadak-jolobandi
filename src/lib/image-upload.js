export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
];

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_DIMENSION = 1000;

export function formatFileSize(bytes = 0) {
  const value = Number(bytes) || 0;
  if (value <= 0) return "۰ بایت";
  if (value < 1024) return `${value} بایت`;
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} کیلوبایت`;
  return `${(value / (1024 * 1024)).toFixed(1)} مگابایت`;
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("خطا در خواندن فایل تصویر"));
    reader.readAsDataURL(file);
  });
}

function loadBitmap(objectUrl) {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("فایل انتخاب‌شده یک تصویر معتبر نیست"));
    img.src = objectUrl;
  });
}

function estimateBase64Bytes(dataUrl) {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) return 0;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.round((base64.length * 3) / 4);
}

/**
 * Validates an image file and prepares either a multipart FormData payload (real backend)
 * or an optimized base64 Data URL payload (mock mode in browser localStorage).
 */
export async function prepareMediaUpload(
  file,
  { folder = "products", title = "", alt = "" } = {}
) {
  if (!file) {
    throw new Error("فایلی برای آپلود انتخاب نشده است");
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error("فرمت مجاز نیست. فقط تصاویر JPG، PNG، WebP و SVG پشتیبانی می‌شوند.");
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error("حجم فایل نباید بیشتر از ۵ مگابایت باشد.");
  }

  const baseName = (file.name || "image").replace(/\.[^.]+$/, "").trim();
  const cleanTitle = (title || baseName || "تصویر جدید").trim();
  const cleanAlt = (alt || cleanTitle).trim();

  if (process.env.NEXT_PUBLIC_USE_MOCK === "false") {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", cleanTitle);
    formData.append("alt", cleanAlt);
    formData.append("folder", folder);
    return formData;
  }

  if (file.type === "image/svg+xml") {
    const dataUrl = await readAsDataUrl(file);
    return {
      title: cleanTitle,
      alt: cleanAlt,
      folder,
      fileName: file.name,
      mimeType: file.type,
      size: file.size || estimateBase64Bytes(dataUrl),
      width: 800,
      height: 800,
      url: dataUrl,
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadBitmap(objectUrl);
    const naturalW = img.naturalWidth || 800;
    const naturalH = img.naturalHeight || 800;
    const scale = Math.min(1, MAX_DIMENSION / Math.max(naturalW, naturalH));
    const targetW = Math.max(1, Math.round(naturalW * scale));
    const targetH = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("مرورگر امکان پردازش تصویر را ندارد");
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let mimeType = "image/webp";
    let dataUrl = canvas.toDataURL("image/webp", 0.82);
    if (!dataUrl.startsWith("data:image/webp")) {
      mimeType = "image/jpeg";
      dataUrl = canvas.toDataURL("image/jpeg", 0.84);
    }

    return {
      title: cleanTitle,
      alt: cleanAlt,
      folder,
      fileName: file.name,
      mimeType,
      size: estimateBase64Bytes(dataUrl),
      width: targetW,
      height: targetH,
      url: dataUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
