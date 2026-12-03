import type { Request } from "express";

export type ClientDeviceInfo = {
  ipAddress: string | null;
  userAgent: string | null;
  deviceType: string;
  browser: string | null;
  os: string | null;
  acceptLanguage: string | null;
};

export function getClientIp(req: Request): string | null {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0]?.trim() || null;
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].split(",")[0]?.trim() || null;
  }
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) return realIp.trim();
  return req.ip || req.socket.remoteAddress || null;
}

function detectDeviceType(ua: string): string {
  if (/bot|crawl|spider|slurp|facebookexternalhit/i.test(ua)) return "bot";
  if (/ipad|tablet|kindle|playbook|silk|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|ipod|android.*mobile|windows phone/i.test(ua)) return "mobile";
  return "desktop";
}

function detectBrowser(ua: string): string | null {
  if (/edg\//i.test(ua)) return "Edge";
  if (/opr\//i.test(ua) || /opera/i.test(ua)) return "Opera";
  if (/chrome\//i.test(ua) && !/edg\//i.test(ua)) return "Chrome";
  if (/safari\//i.test(ua) && !/chrome\//i.test(ua)) return "Safari";
  if (/firefox\//i.test(ua)) return "Firefox";
  if (/msie|trident/i.test(ua)) return "IE";
  return null;
}

function detectOs(ua: string): string | null {
  if (/windows nt/i.test(ua)) return "Windows";
  if (/android/i.test(ua)) return "Android";
  if (/iphone|ipad|ipod/i.test(ua)) return "iOS";
  if (/mac os x/i.test(ua)) return "macOS";
  if (/linux/i.test(ua)) return "Linux";
  if (/cros/i.test(ua)) return "ChromeOS";
  return null;
}

export function parseClientDevice(req: Request): ClientDeviceInfo {
  const userAgent =
    typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"] : null;
  const acceptLanguage =
    typeof req.headers["accept-language"] === "string"
      ? req.headers["accept-language"].slice(0, 200)
      : null;
  const ua = userAgent || "";

  return {
    ipAddress: getClientIp(req),
    userAgent: userAgent ? userAgent.slice(0, 1000) : null,
    deviceType: ua ? detectDeviceType(ua) : "unknown",
    browser: ua ? detectBrowser(ua) : null,
    os: ua ? detectOs(ua) : null,
    acceptLanguage,
  };
}
