import { sourceT } from "@/lib/source-translation";
import type { TFunction } from "i18next";
import type { Options } from "qr-code-styling";
import type { ClipboardEvent } from "react";

import type {
  ParsedQrContent,
  QrCodeToolConfig,
  QrContentType,
  QrGenerateResult,
  QrLogoState,
  QrParseResult,
  WifiEncryption,
} from "./type";

type SelectOption<T extends string> = {
  label: string;
  value: T;
  description: string;
};

const WIFI_FIELD_SEPARATOR = /(?<!\\);/;
const MAX_QR_IMAGE_SIZE = 12 * 1024 * 1024;
const MAX_PARSE_CANVAS_SIZE = 1600;
const UTF8_CHUNK_SIZE = 32768;

export const MAX_LOGO_FILE_SIZE = 4 * 1024 * 1024;
export const MAX_PARSE_FILE_SIZE = MAX_QR_IMAGE_SIZE;

function escapeWifiValue(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/([;,:"])/g, "\\$1");
}

function unescapeWifiValue(value: string) {
  return value.replace(/\\([\\;,:"])/g, "$1");
}

function ensureUrlProtocol(value: string) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    return value;
  }

  return `https://${value}`;
}

function createParsedContent(content: ParsedQrContent) {
  return content;
}

function hexToRgb(hex: string) {
  const normalized = hex.replace("#", "");
  const fullHex =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => `${char}${char}`)
          .join("")
      : normalized;

  const parsed = Number.parseInt(fullHex, 16);

  return {
    r: (parsed >> 16) & 255,
    g: (parsed >> 8) & 255,
    b: parsed & 255,
  };
}

function getRelativeLuminance(hex: string) {
  const { r, g, b } = hexToRgb(hex);

  const normalize = (channel: number) => {
    const value = channel / 255;

    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };

  return 0.2126 * normalize(r) + 0.7152 * normalize(g) + 0.0722 * normalize(b);
}

function getContrastRatio(foreground: string, background: string) {
  const foregroundLuminance = getRelativeLuminance(foreground);
  const backgroundLuminance = getRelativeLuminance(background);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);

  return (lighter + 0.05) / (darker + 0.05);
}

function encodeUtf8ForQr(value: string) {
  const bytes = new TextEncoder().encode(value);
  let encoded = "";

  for (let index = 0; index < bytes.length; index += UTF8_CHUNK_SIZE) {
    const chunk = bytes.subarray(index, index + UTF8_CHUNK_SIZE);
    encoded += String.fromCharCode(...chunk);
  }

  return encoded;
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function createQrStylingOptions(
  config: QrCodeToolConfig,
  payload: string,
  logoState: QrLogoState | null,
): Partial<Options> {
  return {
    type: "svg",
    width: config.size,
    height: config.size,
    data: encodeUtf8ForQr(payload),
    image: logoState?.dataUrl,
    margin: config.margin,
    qrOptions: {
      errorCorrectionLevel: config.errorCorrectionLevel,
      mode: "Byte",
    },
    dotsOptions: {
      color: config.foregroundColor,
      type: config.dotStyle,
    },
    cornersSquareOptions: {
      color: config.foregroundColor,
      type: config.cornerSquareStyle,
    },
    cornersDotOptions: {
      color: config.foregroundColor,
      type: config.cornerDotStyle,
    },
    backgroundOptions: {
      color: config.transparentBackground
        ? "transparent"
        : config.backgroundColor,
    },
    imageOptions: {
      hideBackgroundDots: true,
      imageSize: logoState ? config.logoScale : 0,
      margin: logoState ? config.logoMargin : 0,
      saveAsBlob: true,
    },
  };
}

export function getExampleValue(contentType: QrContentType) {
  switch (contentType) {
    case "text":
      return "欢迎使用 Lynote Toolkit，本二维码可用于文本分享。";
    case "url":
      return "docs.lynote.dev/toolkit/qr-code-tool";
    case "wifi":
      return "Lynote Guest WiFi";
    case "phone":
      return "+86 13800138000";
    case "sms":
      return "你好，我想了解一下二维码工具。";
    case "email":
      return "hello@example.com";
    default:
      return "";
  }
}

export async function extractImageFileFromClipboard(
  event: ClipboardEvent<HTMLElement>,
) {
  const file = Array.from(event.clipboardData.items)
    .find((item) => item.type.startsWith("image/"))
    ?.getAsFile();

  return file ?? null;
}

export function createQrFileName(config: QrCodeToolConfig) {
  return `qr-${config.contentType}-${config.downloadFormat}`;
}

export function createImageMimeType(
  format: QrCodeToolConfig["downloadFormat"],
) {
  if (format === "svg") {
    return "image/svg+xml";
  }

  if (format === "jpeg") {
    return "image/jpeg";
  }

  if (format === "webp") {
    return "image/webp";
  }

  return "image/png";
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  anchor.click();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 0);
}

export function createQrCodeToolMessages(t: TFunction) {
  const QR_MODE_OPTIONS: Array<SelectOption<"generate" | "parse">> = [
    {
      label: t("qr-code-tool:generateQrCode", "生成二维码"),
      value: "generate",
      description: t(
        "qr-code-tool:encodeTextLinksWiFiSettingsAnd",
        "把文本、网址、Wi-Fi 等结构化内容生成二维码。",
      ),
    },
    {
      label: t("qr-code-tool:readQrCode", "解析二维码"),
      value: "parse",
      description: t(
        "qr-code-tool:uploadDropOrPasteAnImageTo",
        "上传、拖拽或粘贴二维码图片，并做结构化识别。",
      ),
    },
  ];

  const QR_CONTENT_TYPE_OPTIONS: Array<SelectOption<QrContentType>> = [
    {
      label: t("qr-code-tool:text", "文本"),
      value: "text",
      description: t(
        "qr-code-tool:notesInstructionsCodeSnippetsOrOtherText",
        "适合普通说明、备注、代码片段或任意文本内容。",
      ),
    },
    {
      label: t("qr-code-tool:url", "网址"),
      value: "url",
      description: t(
        "qr-code-tool:webPagesEventPagesDocumentationAndDownloads",
        "适合网页链接、活动落地页、文档地址和下载地址。",
      ),
    },
    {
      label: "Wi-Fi",
      value: "wifi",
      description: t(
        "qr-code-tool:connectGuestsOrDevicesToAWireless",
        "适合访客联网、门店网络或家庭设备快速配网。",
      ),
    },
    {
      label: t("qr-code-tool:phone", "电话"),
      value: "phone",
      description: t(
        "qr-code-tool:openTheDialerWithAContactNumber",
        "扫码后可直接发起拨号，适合客服和商务联系方式。",
      ),
    },
    {
      label: t("qr-code-tool:sms", "短信"),
      value: "sms",
      description: t(
        "qr-code-tool:openATextMessageWithARecipient",
        "扫码后可自动带出手机号和短信内容。",
      ),
    },
    {
      label: t("qr-code-tool:email", "邮箱"),
      value: "email",
      description: t(
        "qr-code-tool:composeAMessageWithARecipientSubject",
        "生成带收件人、主题和正文的邮件二维码。",
      ),
    },
  ];

  const WIFI_ENCRYPTION_OPTIONS: Array<SelectOption<WifiEncryption>> = [
    {
      label: "WPA / WPA2",
      value: "WPA",
      description: t(
        "qr-code-tool:commonWirelessNetworkSecuritySetting",
        "当前最常见的无线网络加密方式。",
      ),
    },
    {
      label: "WEP",
      value: "WEP",
      description: t(
        "qr-code-tool:forLegacyDevicesOnly",
        "仅适用于部分旧设备，不建议新环境继续使用。",
      ),
    },
    {
      label: t("qr-code-tool:noPassword", "无密码"),
      value: "nopass",
      description: t(
        "qr-code-tool:openNetworkNoPasswordIsIncluded",
        "开放网络，不会携带 Wi-Fi 密码字段。",
      ),
    },
  ];

  const QR_DOT_STYLE_OPTIONS: Array<
    SelectOption<QrCodeToolConfig["dotStyle"]>
  > = [
    {
      label: t("qr-code-tool:squares", "方块"),
      value: "square",
      description: t(
        "qr-code-tool:standardStyleForPrintingAndScanningAt",
        "最稳妥的标准样式，适合打印与远距离扫码。",
      ),
    },
    {
      label: t("qr-code-tool:dots", "圆点"),
      value: "dots",
      description: t(
        "qr-code-tool:aLighterStyleForPostersAndSocial",
        "视觉更轻，适合海报和社交分享图。",
      ),
    },
    {
      label: t("qr-code-tool:rounded", "圆角"),
      value: "rounded",
      description: t(
        "qr-code-tool:balancedReadabilityAndAppearance",
        "兼顾美观与可读性，是首版默认推荐样式。",
      ),
    },
    {
      label: "Classy",
      value: "classy",
      description: t(
        "qr-code-tool:aDecorativeStyleForBrandedMaterials",
        "风格更活跃，适合品牌物料。",
      ),
    },
    {
      label: "Classy Rounded",
      value: "classy-rounded",
      description: t(
        "qr-code-tool:balancesStylingAndScanReliability",
        "在艺术感和识别率之间做折中。",
      ),
    },
    {
      label: "Extra Rounded",
      value: "extra-rounded",
      description: t(
        "qr-code-tool:softerShapeUseHigherErrorCorrection",
        "更柔和，但建议搭配较高容错等级。",
      ),
    },
  ];

  const QR_CORNER_SQUARE_OPTIONS: Array<
    SelectOption<QrCodeToolConfig["cornerSquareStyle"]>
  > = [
    {
      label: t("qr-code-tool:squareCorners", "方角"),
      value: "square",
      description: t(
        "qr-code-tool:standardFinderOutlineForReliableScanning",
        "默认识别稳定性最好。",
      ),
    },
    {
      label: t("qr-code-tool:rounded", "圆角"),
      value: "rounded",
      description: t(
        "qr-code-tool:roundedOutlineForASofterAppearance",
        "更柔和，适合品牌风格统一。",
      ),
    },
    {
      label: t("qr-code-tool:dotted", "点状"),
      value: "dot",
      description: t(
        "qr-code-tool:aLighterVisualStyle",
        "适合更轻的视觉表现。",
      ),
    },
    {
      label: "Extra Rounded",
      value: "extra-rounded",
      description: t("qr-code-tool:aMoreRoundedOutline", "更明显的圆角轮廓。"),
    },
    {
      label: "Classy",
      value: "classy",
      description: t(
        "qr-code-tool:decorativeFinderOutline",
        "偏装饰性的定位角样式。",
      ),
    },
    {
      label: "Classy Rounded",
      value: "classy-rounded",
      description: t(
        "qr-code-tool:designedForPosterArtwork",
        "更适合海报类视觉稿。",
      ),
    },
  ];

  const QR_CORNER_DOT_OPTIONS: Array<
    SelectOption<QrCodeToolConfig["cornerDotStyle"]>
  > = [
    {
      label: t("qr-code-tool:squares", "方块"),
      value: "square",
      description: t("qr-code-tool:standardReliableShape", "默认最稳妥。"),
    },
    {
      label: t("qr-code-tool:dots", "圆点"),
      value: "dot",
      description: t("qr-code-tool:matchesDottedModules", "与圆点主体更统一。"),
    },
    {
      label: t("qr-code-tool:rounded", "圆角"),
      value: "rounded",
      description: t(
        "qr-code-tool:softShapeForBrandedDesigns",
        "适合更柔和的品牌视觉。",
      ),
    },
    {
      label: "Extra Rounded",
      value: "extra-rounded",
      description: t(
        "qr-code-tool:distinctiveShapeTestTheResultWithA",
        "风格更明显，建议注意识别率。",
      ),
    },
    {
      label: "Classy",
      value: "classy",
      description: t(
        "qr-code-tool:decorativeFinderDot",
        "偏装饰性的角点样式。",
      ),
    },
    {
      label: "Classy Rounded",
      value: "classy-rounded",
      description: t(
        "qr-code-tool:aMoreStylizedAppearance",
        "适合更强的美化风格。",
      ),
    },
  ];

  const QR_ERROR_CORRECTION_OPTIONS: Array<
    SelectOption<QrCodeToolConfig["errorCorrectionLevel"]>
  > = [
    {
      label: "L",
      value: "L",
      description: t(
        "qr-code-tool:lowestRedundancyAndDensityBestForSimple",
        "容错最低，码点更简洁，适合无 Logo 的简单场景。",
      ),
    },
    {
      label: "M",
      value: "M",
      description: t(
        "qr-code-tool:balancesScanningReliabilityAndDensity",
        "常规默认级别，兼顾识别率和密度。",
      ),
    },
    {
      label: "Q",
      value: "Q",
      description: t(
        "qr-code-tool:suitableForASmallLogoOrLight",
        "更适合加 Logo 或轻度美化场景。",
      ),
    },
    {
      label: "H",
      value: "H",
      description: t(
        "qr-code-tool:highestRedundancySuitableForLargerLogosOr",
        "容错最高，更适合较大 Logo 或复杂样式。",
      ),
    },
  ];

  const QR_DOWNLOAD_FORMAT_OPTIONS: Array<
    SelectOption<QrCodeToolConfig["downloadFormat"]>
  > = [
    {
      label: "PNG",
      value: "png",
      description: t(
        "qr-code-tool:suitableForSharingPostersAndDocuments",
        "适合大多数分享、海报和办公使用。",
      ),
    },
    {
      label: "SVG",
      value: "svg",
      description: t(
        "qr-code-tool:scalableVectorFormatForFurtherEditing",
        "适合继续设计编辑和矢量输出。",
      ),
    },
    {
      label: "JPEG",
      value: "jpeg",
      description: t(
        "qr-code-tool:forDestinationsThatRequireJpg",
        "适合兼容某些仅接受 JPG 的场景。",
      ),
    },
    {
      label: "WebP",
      value: "webp",
      description: t(
        "qr-code-tool:compactImageFormatForModernBrowsers",
        "体积更小，适合现代 Web 资源。",
      ),
    },
  ];

  const DEFAULT_QR_CODE_TOOL_CONFIG: QrCodeToolConfig = {
    mode: "generate",
    contentType: "url",
    textValue: t(
      "qr-code-tool:welcomeToTheLynoteToolkitQrTool",
      "欢迎使用 Lynote Toolkit 二维码工具",
    ),
    urlValue: "https://lynote.dev",
    autoPrependProtocol: true,
    wifiSsid: "Lynote Guest WiFi",
    wifiPassword: "guest-2026",
    wifiEncryption: "WPA",
    wifiHidden: false,
    phoneNumber: "+86 13800138000",
    smsNumber: "+86 13800138000",
    smsMessage: t(
      "qr-code-tool:helloHowDoIUseTheQr",
      "你好，我想咨询一下二维码工具的用法。",
    ),
    emailTo: "hello@example.com",
    emailSubject: t("qr-code-tool:qrToolInquiry", "二维码工具咨询"),
    emailBody: t(
      "qr-code-tool:helloIWouldLikeToLearnMore",
      "你好，我想进一步了解这个工具的使用方式。",
    ),
    size: 320,
    margin: 12,
    foregroundColor: "#111827",
    backgroundColor: "#ffffff",
    transparentBackground: false,
    dotStyle: "rounded",
    cornerSquareStyle: "extra-rounded",
    cornerDotStyle: "dot",
    errorCorrectionLevel: "Q",
    logoScale: 0.22,
    logoMargin: 6,
    downloadFormat: "png",
  };

  function normalizeUrl(value: string, autoPrependProtocol: boolean) {
    const trimmed = value.trim();

    if (!trimmed) {
      throw new Error(t("qr-code-tool:enterAUrl", "请输入网址内容。"));
    }

    const normalized = autoPrependProtocol
      ? ensureUrlProtocol(trimmed)
      : trimmed;

    try {
      const parsed = new URL(normalized);

      if (!parsed.protocol || !parsed.host) {
        throw new Error("invalid");
      }
    } catch {
      throw new Error(
        t(
          "qr-code-tool:enterAFullUrlOrEnableAutomatic",
          "网址格式不合法，请输入完整链接或开启自动补全协议。",
        ),
      );
    }

    return normalized;
  }

  function buildMailToUrl(config: QrCodeToolConfig) {
    const emailTo = config.emailTo.trim();

    if (!emailTo) {
      throw new Error(
        t("qr-code-tool:enterARecipientEmailAddress", "请输入收件邮箱地址。"),
      );
    }

    const mailto = new URL(`mailto:${emailTo}`);

    if (config.emailSubject.trim()) {
      mailto.searchParams.set("subject", config.emailSubject.trim());
    }

    if (config.emailBody.trim()) {
      mailto.searchParams.set("body", config.emailBody.trim());
    }

    return mailto.toString();
  }

  function buildWifiPayload(config: QrCodeToolConfig) {
    if (!config.wifiSsid.trim()) {
      throw new Error(
        t(
          "qr-code-tool:enterTheWiFiNetworkNameSsid",
          "请输入 Wi-Fi 名称（SSID）。",
        ),
      );
    }

    if (config.wifiEncryption !== "nopass" && !config.wifiPassword.trim()) {
      throw new Error(
        t(
          "qr-code-tool:enterThePasswordForThisWiFi",
          "当前 Wi-Fi 加密方式需要填写密码。",
        ),
      );
    }

    const fields = [
      `T:${config.wifiEncryption}`,
      `S:${escapeWifiValue(config.wifiSsid)}`,
    ];

    if (config.wifiEncryption !== "nopass") {
      fields.push(`P:${escapeWifiValue(config.wifiPassword)}`);
    }

    if (config.wifiHidden) {
      fields.push("H:true");
    }

    return `WIFI:${fields.join(";")};;`;
  }

  function parseWifiPayload(rawValue: string) {
    const content = rawValue.slice(5).replace(/;;$/, "");
    const entries = content.split(WIFI_FIELD_SEPARATOR).filter(Boolean);
    const fields = new Map<string, string>();

    for (const entry of entries) {
      const separatorIndex = entry.indexOf(":");

      if (separatorIndex === -1) {
        continue;
      }

      const key = entry.slice(0, separatorIndex);
      const value = entry.slice(separatorIndex + 1);
      fields.set(key, unescapeWifiValue(value));
    }

    const encryption = fields.get("T") || "WPA";
    const ssid = fields.get("S") || "";
    const password = fields.get("P") || "";
    const hidden = fields.get("H") === "true";

    return createParsedContent({
      type: "wifi",
      title: t("qr-code-tool:wiFiQrCode", "Wi-Fi 二维码"),
      description: t(
        "qr-code-tool:wirelessSettingsDetectedUseThemToConnect",
        "已识别出无线网络配置，可用于访客联网或设备配网。",
      ),
      fields: [
        {
          label: "SSID",
          value: ssid || t("qr-code-tool:unknown", "未识别"),
        },
        { label: t("qr-code-tool:security", "加密方式"), value: encryption },
        {
          label: t("qr-code-tool:password", "密码"),
          value: password || t("qr-code-tool:noPassword", "无密码"),
        },
        {
          label: t("qr-code-tool:hiddenNetwork", "隐藏网络"),
          value: hidden
            ? t("qr-code-tool:yes", "是")
            : t("qr-code-tool:no", "否"),
        },
      ],
      actions: [],
    });
  }

  function parseMailToPayload(rawValue: string) {
    try {
      const parsed = new URL(rawValue);

      return createParsedContent({
        type: "email",
        title: t("qr-code-tool:emailQrCode", "邮件二维码"),
        description: t(
          "qr-code-tool:opensAnEmailClientWithTheEncoded",
          "扫码后可直接打开邮件客户端并填充基础内容。",
        ),
        fields: [
          {
            label: t("qr-code-tool:recipient", "收件人"),
            value: parsed.pathname || t("qr-code-tool:notSpecified", "未填写"),
          },
          {
            label: t("qr-code-tool:subject", "主题"),
            value:
              parsed.searchParams.get("subject") ||
              t("qr-code-tool:notSpecified", "未填写"),
          },
          {
            label: t("qr-code-tool:body", "正文"),
            value:
              parsed.searchParams.get("body") ||
              t("qr-code-tool:notSpecified", "未填写"),
          },
        ],
        actions: [
          {
            label: t("qr-code-tool:openEmailClient", "打开邮件客户端"),
            href: rawValue,
          },
        ],
      });
    } catch {
      return createTextContent(rawValue);
    }
  }

  function parseSmsPayload(rawValue: string) {
    const smsToMatched = /^SMSTO:([^:]*):([\s\S]*)$/i.exec(rawValue);

    if (smsToMatched) {
      return createParsedContent({
        type: "sms",
        title: t("qr-code-tool:smsQrCode", "短信二维码"),
        description: t(
          "qr-code-tool:opensATextMessageWithTheRecipient",
          "扫码后可直接带出手机号和短信内容。",
        ),
        fields: [
          {
            label: t("qr-code-tool:mobileNumber", "手机号"),
            value: smsToMatched[1] || t("qr-code-tool:notSpecified", "未填写"),
          },
          {
            label: t("qr-code-tool:message", "短信内容"),
            value: smsToMatched[2] || t("qr-code-tool:notSpecified", "未填写"),
          },
        ],
        actions: [
          {
            label: t("qr-code-tool:sendSms", "发短信"),
            href: `sms:${smsToMatched[1]}`,
          },
        ],
      });
    }

    try {
      const parsed = new URL(rawValue);

      return createParsedContent({
        type: "sms",
        title: t("qr-code-tool:smsQrCode", "短信二维码"),
        description: t(
          "qr-code-tool:smsLinkDetected",
          "已识别出短信协议链接。",
        ),
        fields: [
          {
            label: t("qr-code-tool:mobileNumber", "手机号"),
            value: parsed.pathname || t("qr-code-tool:notSpecified", "未填写"),
          },
          {
            label: t("qr-code-tool:message", "短信内容"),
            value:
              parsed.searchParams.get("body") ||
              t("qr-code-tool:notSpecified", "未填写"),
          },
        ],
        actions: [
          { label: t("qr-code-tool:sendSms", "发短信"), href: rawValue },
        ],
      });
    } catch {
      return createTextContent(rawValue);
    }
  }

  function createTextContent(rawValue: string) {
    return createParsedContent({
      type: "text",
      title: t("qr-code-tool:textQrCode", "文本二维码"),
      description: t(
        "qr-code-tool:noStructuredFormatDetectedDisplayingThePayload",
        "当前内容不属于常见结构化协议，按普通文本展示。",
      ),
      fields: [
        {
          label: t("qr-code-tool:textContent", "文本内容"),
          value: rawValue,
        },
      ],
      actions: [],
    });
  }

  function getEstimatedComplexity(payloadLength: number) {
    if (payloadLength <= 40) {
      return t("qr-code-tool:low", "低");
    }

    if (payloadLength <= 120) {
      return t("qr-code-tool:medium", "中");
    }

    if (payloadLength <= 240) {
      return t("qr-code-tool:high", "高");
    }

    return t("qr-code-tool:highProducesADenserCode", "较高，二维码会更密集");
  }

  function getContentTypeLabel(value: QrContentType) {
    return (
      QR_CONTENT_TYPE_OPTIONS.find((option) => option.value === value)?.label ??
      value
    );
  }

  function getParseModeLabel(value: QrCodeToolConfig["mode"]) {
    return (
      QR_MODE_OPTIONS.find((option) => option.value === value)?.label ?? value
    );
  }

  function buildQrPayload(config: QrCodeToolConfig) {
    switch (config.contentType) {
      case "text": {
        const textValue = config.textValue.trim();

        if (!textValue) {
          throw new Error(t("qr-code-tool:enterText", "请输入文本内容。"));
        }

        return textValue;
      }
      case "url":
        return normalizeUrl(config.urlValue, config.autoPrependProtocol);
      case "wifi":
        return buildWifiPayload(config);
      case "phone": {
        const phoneNumber = config.phoneNumber.trim();

        if (!phoneNumber) {
          throw new Error(
            t("qr-code-tool:enterAPhoneNumber", "请输入电话号码。"),
          );
        }

        return `tel:${phoneNumber}`;
      }
      case "sms": {
        const smsNumber = config.smsNumber.trim();

        if (!smsNumber) {
          throw new Error(
            t(
              "qr-code-tool:enterTheSmsRecipientSNumber",
              "请输入短信接收手机号。",
            ),
          );
        }

        return `SMSTO:${smsNumber}:${config.smsMessage.trim()}`;
      }
      case "email":
        return buildMailToUrl(config);
      default:
        return config.textValue.trim();
    }
  }

  function parseQrContent(rawValue: string): ParsedQrContent {
    const trimmed = rawValue.trim();

    if (!trimmed) {
      return createTextContent("");
    }

    if (/^WIFI:/i.test(trimmed)) {
      return parseWifiPayload(trimmed);
    }

    if (/^mailto:/i.test(trimmed)) {
      return parseMailToPayload(trimmed);
    }

    if (/^SMSTO:/i.test(trimmed) || /^sms:/i.test(trimmed)) {
      return parseSmsPayload(trimmed);
    }

    if (/^tel:/i.test(trimmed)) {
      const numberValue = trimmed.replace(/^tel:/i, "");

      return createParsedContent({
        type: "phone",
        title: t("qr-code-tool:phoneQrCode", "电话二维码"),
        description: t(
          "qr-code-tool:scanToOpenTheDialer",
          "扫码后可直接发起拨号。",
        ),
        fields: [
          {
            label: t("qr-code-tool:phoneNumber", "电话号码"),
            value: numberValue || t("qr-code-tool:notSpecified", "未填写"),
          },
        ],
        actions: [{ label: t("qr-code-tool:call", "拨打电话"), href: trimmed }],
      });
    }

    try {
      const parsedUrl = new URL(trimmed);

      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        return createParsedContent({
          type: "url",
          title: t("qr-code-tool:urlQrCode", "网址二维码"),
          description: t(
            "qr-code-tool:webLinkDetected",
            "已识别出网页链接，适合跳转官网、文档或活动页。",
          ),
          fields: [
            {
              label: t("qr-code-tool:scheme", "协议"),
              value: parsedUrl.protocol.replace(":", "").toUpperCase(),
            },
            { label: t("qr-code-tool:host", "主机"), value: parsedUrl.host },
            {
              label: t("qr-code-tool:path", "路径"),
              value: parsedUrl.pathname || "/",
            },
            {
              label: t("qr-code-tool:fullUrl", "完整链接"),
              value: parsedUrl.toString(),
            },
          ],
          actions: [
            {
              label: t("qr-code-tool:openLink", "打开链接"),
              href: parsedUrl.toString(),
            },
          ],
        });
      }
    } catch {
      // ignore url parse failure
    }

    return createTextContent(trimmed);
  }

  function generateQrResult(
    config: QrCodeToolConfig,
    logoState: QrLogoState | null,
  ): QrGenerateResult {
    const payload = buildQrPayload(config);
    const warnings: string[] = [];

    if (config.transparentBackground) {
      warnings.push(
        t(
          "qr-code-tool:placeTransparentCodesOnASolidLight",
          "当前启用了透明背景，建议放在纯色浅底上使用，避免扫码区域丢失。",
        ),
      );
    }

    if (!config.transparentBackground) {
      const contrastRatio = getContrastRatio(
        config.foregroundColor,
        config.backgroundColor,
      );

      if (contrastRatio < 2.5) {
        warnings.push(
          t(
            "qr-code-tool:lowContrastCanMakeTheQrCode",
            "前景色与背景色对比度偏低，可能会影响扫码识别率。",
          ),
        );
      }
    }

    if (logoState && config.logoScale > 0.3) {
      warnings.push(
        t(
          "qr-code-tool:keepTheLogoBelow30AndUse",
          "Logo 占比偏大，建议控制在 30% 以内并使用更高容错等级。",
        ),
      );
    }

    if (
      logoState &&
      config.errorCorrectionLevel !== "Q" &&
      config.errorCorrectionLevel !== "H"
    ) {
      warnings.push(
        t(
          "qr-code-tool:withALogoUseErrorCorrectionLevel",
          "当前已添加 Logo，建议把容错等级提升到 Q 或 H。",
        ),
      );
    }

    if (payload.length > 200) {
      warnings.push(
        t(
          "qr-code-tool:longerContentProducesADenserCodeCheck",
          "当前内容较长，二维码会更密集，建议优先控制扫码尺寸和打印清晰度。",
        ),
      );
    }

    if (config.contentType === "url" && /^http:\/\//i.test(payload)) {
      warnings.push(
        t(
          "qr-code-tool:thisLinkUsesHttpConsiderHttpsWhen",
          "当前链接为 HTTP 非加密地址，公开传播时建议改为 HTTPS。",
        ),
      );
    }

    return {
      payload,
      parsed: parseQrContent(payload),
      warnings,
      payloadLength: payload.length,
      estimatedComplexity: getEstimatedComplexity(payload.length),
    };
  }

  async function readFileAsDataUrl(file: File) {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
          return;
        }

        reject(
          new Error(
            t(
              "qr-code-tool:couldNotReadTheImageTryAgain",
              "图片读取失败，请重试。",
            ),
          ),
        );
      };

      reader.onerror = () => {
        reject(
          new Error(
            t(
              "qr-code-tool:couldNotReadTheImageTryAgain",
              "图片读取失败，请重试。",
            ),
          ),
        );
      };

      reader.readAsDataURL(file);
    });
  }

  async function loadImageElement(dataUrl: string) {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();

      image.onload = () => {
        resolve(image);
      };

      image.onerror = () => {
        reject(
          new Error(
            t(
              "qr-code-tool:couldNotLoadTheImageCheckIts",
              "图片无法正常加载，请确认文件格式是否正确。",
            ),
          ),
        );
      };

      image.src = dataUrl;
    });
  }

  async function getImageDataFromFile(file: File) {
    const imageDataUrl = await readFileAsDataUrl(file);
    const image = await loadImageElement(imageDataUrl);
    const scale = Math.min(
      1,
      MAX_PARSE_CANVAS_SIZE / Math.max(image.width, image.height),
    );
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });

    if (!context) {
      throw new Error(
        t(
          "qr-code-tool:theBrowserCouldNotInitializeImageDecoding",
          "当前浏览器无法创建图像解析上下文。",
        ),
      );
    }

    canvas.width = width;
    canvas.height = height;
    context.drawImage(image, 0, 0, width, height);

    return {
      imageDataUrl,
      width,
      height,
      pixels: context.getImageData(0, 0, width, height).data,
    };
  }

  async function parseQrFromFile(file: File): Promise<QrParseResult> {
    if (file.size > MAX_PARSE_FILE_SIZE) {
      throw new Error(
        t(
          "qr-code-tool:thisImageExceedsCompressItAndTry",
          "当前图片超过 {{value0}}，请压缩后再试。",
          { value0: formatFileSize(MAX_PARSE_FILE_SIZE) },
        ),
      );
    }

    const [{ default: jsQR }, imageData] = await Promise.all([
      import("jsqr"),
      getImageDataFromFile(file),
    ]);
    const qrCode = jsQR(imageData.pixels, imageData.width, imageData.height, {
      inversionAttempts: "attemptBoth",
    });

    if (!qrCode) {
      throw new Error(
        t(
          "qr-code-tool:noQrCodeFoundTryAClearer",
          "未在当前图片中识别到二维码，请尝试更清晰的截图或原图。",
        ),
      );
    }

    const warnings: string[] = [];

    if (imageData.width < 200 || imageData.height < 200) {
      warnings.push(
        t(
          "qr-code-tool:lowResolutionImageTryASharperOriginal",
          "当前图片分辨率较低，如有识别异常，建议上传更清晰的原图。",
        ),
      );
    }

    return {
      rawValue: qrCode.data,
      parsed: parseQrContent(qrCode.data),
      imageName: file.name,
      imageSize: file.size,
      width: imageData.width,
      height: imageData.height,
      scannedAt: Date.now(),
      imageDataUrl: imageData.imageDataUrl,
      warnings,
    };
  }
  return {
    QR_MODE_OPTIONS,
    QR_CONTENT_TYPE_OPTIONS,
    WIFI_ENCRYPTION_OPTIONS,
    QR_DOT_STYLE_OPTIONS,
    QR_CORNER_SQUARE_OPTIONS,
    QR_CORNER_DOT_OPTIONS,
    QR_ERROR_CORRECTION_OPTIONS,
    QR_DOWNLOAD_FORMAT_OPTIONS,
    DEFAULT_QR_CODE_TOOL_CONFIG,
    getContentTypeLabel,
    getParseModeLabel,
    buildQrPayload,
    parseQrContent,
    generateQrResult,
    readFileAsDataUrl,
    parseQrFromFile,
  };
}
export const {
  QR_MODE_OPTIONS,
  QR_CONTENT_TYPE_OPTIONS,
  WIFI_ENCRYPTION_OPTIONS,
  QR_DOT_STYLE_OPTIONS,
  QR_CORNER_SQUARE_OPTIONS,
  QR_CORNER_DOT_OPTIONS,
  QR_ERROR_CORRECTION_OPTIONS,
  QR_DOWNLOAD_FORMAT_OPTIONS,
  DEFAULT_QR_CODE_TOOL_CONFIG,
  getContentTypeLabel,
  getParseModeLabel,
  buildQrPayload,
  parseQrContent,
  generateQrResult,
  readFileAsDataUrl,
  parseQrFromFile,
} = createQrCodeToolMessages(sourceT);
