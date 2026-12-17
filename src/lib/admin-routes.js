export function normalizeHost(rawHost = "") {
  return String(rawHost || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/:(80|443)$/, "");
}

export function stripPort(host = "") {
  return normalizeHost(host).replace(/:\d+$/, "");
}

export function getConfiguredAdminHosts() {
  const raw = process.env.NEXT_PUBLIC_ADMIN_HOST || "";
  return raw
    .split(",")
    .map((entry) => normalizeHost(entry))
    .filter(Boolean);
}

export function isAdminHostSeparationEnabled() {
  return getConfiguredAdminHosts().length > 0;
}

export function isAdminHostname(rawHost = "") {
  const normalized = normalizeHost(rawHost);
  if (!normalized) return false;

  const bareHost = stripPort(normalized);
  if (bareHost === "panel.localhost") {
    return true;
  }

  const configured = getConfiguredAdminHosts();
  if (configured.length === 0) return false;

  return configured.some(
    (entry) => entry === normalized || stripPort(entry) === bareHost
  );
}

export function toAdminHref(internalPath = "/admin", isDedicatedHost = isAdminHostSeparationEnabled()) {
  if (!internalPath || typeof internalPath !== "string") {
    return isDedicatedHost ? "/" : "/admin";
  }

  if (!isDedicatedHost) {
    return internalPath;
  }

  const qIndex = internalPath.indexOf("?");
  const pathname = qIndex >= 0 ? internalPath.slice(0, qIndex) : internalPath;
  const search = qIndex >= 0 ? internalPath.slice(qIndex) : "";

  if (pathname === "/admin-login") {
    return `/login${search}`;
  }

  if (pathname === "/admin") {
    return `/${search}`;
  }

  if (pathname.startsWith("/admin/")) {
    return `${pathname.slice("/admin".length)}${search}`;
  }

  return internalPath;
}

export function toInternalAdminPath(publicPath = "/") {
  if (!publicPath || typeof publicPath !== "string") return "/admin";
  const qIndex = publicPath.indexOf("?");
  const pathname = qIndex >= 0 ? publicPath.slice(0, qIndex) : publicPath;
  const search = qIndex >= 0 ? publicPath.slice(qIndex) : "";

  if (pathname === "/login") return `/admin-login${search}`;
  if (pathname === "/" || pathname === "") return `/admin${search}`;
  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/admin-login")) {
    return `${pathname}${search}`;
  }
  return `/admin${pathname.startsWith("/") ? pathname : `/${pathname}`}${search}`;
}

export function getStorefrontUrl(path = "/") {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const envUrl = (process.env.NEXT_PUBLIC_STOREFRONT_URL || "").trim().replace(/\/+$/, "");

  if (envUrl) {
    return `${envUrl}${normalizedPath}`;
  }

  if (typeof window !== "undefined") {
    const bare = stripPort(window.location.host);
    if (bare === "panel.localhost") {
      const port = window.location.port ? `:${window.location.port}` : "";
      return `${window.location.protocol}//localhost${port}${normalizedPath}`;
    }
  }

  return normalizedPath;
}

export function isExternalUrl(url = "") {
  return /^https?:\/\//i.test(String(url || ""));
}
