import type { Metadata } from "next";
import { localizedPath, type Locale } from "./locale";

export const SITE_NAME = "Lynote Toolkit";
export const SITE_TITLE = "Lynote Toolkit 开发者在线工具箱";
export const SITE_DESCRIPTION =
  "面向开发者的浏览器本地工具站，提供数据转换、JSON 格式化、Base64 / Base64URL 编解码、URL 编解码与参数解析、二维码生成与解析、颜色转换、JWT 解析验签、密钥生成、哈希/HMAC、RSA 联调等在线工具。";
export const SITE_BASE_PATH = process.env.NEXT_PUBLIC_SITE_BASE_PATH || "";
const LOCAL_SITE_ORIGIN = "http://localhost:3000";
export const SITE_ORIGIN =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || LOCAL_SITE_ORIGIN;

/**
 * 工具分类类型。
 */
export type ToolCategory =
  | "encoding"
  | "color"
  | "data"
  | "security"
  | "network";

/**
 * 工具卡片图标标识。
 */
export type ToolIconKey =
  | "barcode"
  | "binary"
  | "color"
  | "cron"
  | "data"
  | "diff"
  | "hash"
  | "json"
  | "jwt"
  | "key"
  | "link"
  | "network"
  | "qr"
  | "rsa";

/**
 * 工具路由与展示配置。
 */
export type ToolRouteConfig = {
  route: string;

  title: string;
  shortTitle: string;
  description: string;
  keywords: string[];
  category: string;
  categoryId: ToolCategory;
  chip: string;
  iconKey: ToolIconKey;
};

export const TOOL_ROUTE_CONFIGS = [
  { route: "/subnet-calculator", categoryId: "network", iconKey: "network" },
  { route: "/cron-tool", categoryId: "data", iconKey: "cron" },
  { route: "/diff-tool", categoryId: "data", iconKey: "diff" },
  { route: "/data-converter", categoryId: "data", iconKey: "data" },
  { route: "/base64-tool", categoryId: "encoding", iconKey: "binary" },
  { route: "/json-formatting", categoryId: "data", iconKey: "json" },
  { route: "/color-converter", categoryId: "color", iconKey: "color" },
  { route: "/url-encoder", categoryId: "encoding", iconKey: "link" },
  { route: "/qr-code-tool", categoryId: "data", iconKey: "qr" },
  { route: "/barcode-tool", categoryId: "encoding", iconKey: "barcode" },
  { route: "/key-generator", categoryId: "security", iconKey: "key" },
  { route: "/jwt-debugger", categoryId: "security", iconKey: "jwt" },
  { route: "/hash-generator", categoryId: "security", iconKey: "hash" },
  { route: "/rsa-tool", categoryId: "security", iconKey: "rsa" },
] as const;
export type ToolSlug =
  (typeof TOOL_ROUTE_CONFIGS)[number]["route"] extends `/${infer Slug}`
    ? Slug
    : never;

export function getToolRouteConfig(route: string) {
  const config = TOOL_ROUTE_CONFIGS.find((item) => item.route === route);

  if (!config) {
    throw new Error(`Unknown tool route config: ${route}`);
  }

  return config;
}

export function withBasePath(pathname: string) {
  if (!SITE_BASE_PATH) {
    return pathname;
  }

  if (pathname === "/") {
    return SITE_BASE_PATH;
  }

  return `${SITE_BASE_PATH}${pathname}`;
}

export function absoluteUrl(pathname: string) {
  return new URL(withBasePath(pathname), `${SITE_ORIGIN}/`).toString();
}

type CreatePageMetadataOptions = {
  title?: string;
  locale?: Locale;
  absoluteTitle?: string;
  description: string;
  pathname: string;
  keywords?: string[];
  robots?: Metadata["robots"];
};

export function createPageMetadata({
  title,
  absoluteTitle,
  description,
  pathname,
  keywords = [],
  robots,
  locale = "zh-CN",
}: CreatePageMetadataOptions): Metadata {
  const resolvedTitle = absoluteTitle ? { absolute: absoluteTitle } : title;

  return {
    metadataBase: new URL(SITE_ORIGIN),
    title: resolvedTitle,
    description,
    keywords,
    alternates: {
      canonical: absoluteUrl(localizedPath(pathname, locale)),
      languages: {
        "zh-CN": absoluteUrl(pathname),
        en: absoluteUrl(localizedPath(pathname, "en")),
      },
    },
    openGraph: {
      title: absoluteTitle ?? title ?? SITE_TITLE,
      description,
      url: absoluteUrl(localizedPath(pathname, locale)),
      siteName: SITE_NAME,
      locale: locale === "en" ? "en_US" : "zh_CN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: absoluteTitle ?? title ?? SITE_TITLE,
      description,
    },
    robots,
  };
}

export function createToolMetadata(
  config: ToolRouteConfig,
  locale: Locale = "zh-CN",
) {
  return createPageMetadata({
    title: config.title,
    description: config.description,
    pathname: config.route,
    locale,
    keywords: config.keywords,
  });
}

export function createWebsiteJsonLd(locale: Locale, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: absoluteUrl(localizedPath("/", locale)),
    description,
    inLanguage: locale,
  };
}

export function createSoftwareApplicationJsonLd(
  config: ToolRouteConfig,
  locale: Locale = "zh-CN",
) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: config.title,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
    isAccessibleForFree: true,
    url: absoluteUrl(localizedPath(config.route, locale)),
    description: config.description,
    inLanguage: locale,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };
}
