"use client";

import { sourceT } from "@/lib/source-translation";
import { useToolMessages } from "@/lib/use-tool-messages";
import type { TFunction } from "i18next";
import { AlertTriangleIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "lynote-ui/alert";
import { Badge } from "lynote-ui/badge";
import { Button } from "lynote-ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "lynote-ui/card";
import { toast } from "lynote-ui/sonner";
import { Textarea } from "lynote-ui/textarea";
import QRCodeStyling from "qr-code-styling";
import type { FC } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createQrCodeToolMessages } from "../utils";

import { cn } from "@/lib/utils";
import Image from "next/image";

import {
  ToolEmptyState,
  ToolErrorState,
  ToolLoadingState,
} from "@/components/ToolState";

import { useT } from "next-i18next/client";
import { useQrCodeToolContext } from "../hooks/useQrCodeToolContext";
import {
  createImageMimeType,
  createQrFileName,
  createQrStylingOptions,
  downloadBlob,
  formatFileSize,
} from "../utils";

function formatScannedAt(timestamp: number, t: TFunction = sourceT) {
  return new Intl.DateTimeFormat(t("common:languageCode", "zh-CN"), {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(timestamp);
}

function getQrRenderErrorMessage(error: unknown, t: TFunction = sourceT) {
  const detail =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";

  if (/code length overflow/i.test(detail)) {
    return t(
      "qr-code-tool:pleaseShortenTheContentOrLowerTheTolerance",
      "当前内容超过所选容错等级的二维码容量，请缩短内容或降低容错等级。",
    );
  }

  return detail
    ? t("qr-code-tool:couldNotRenderQrCode", "二维码渲染失败：{{value0}}", {
        value0: detail,
      })
    : t(
        "qr-code-tool:twoDimensionalRenderingFailedCheckTheContentAnd",
        "二维码渲染失败，请检查内容和样式配置。",
      );
}

/**
 * 二维码预览与结果面板。
 */
const ResultPanel: FC = () => {
  const { t } = useT();
  const { DEFAULT_QR_CODE_TOOL_CONFIG, getContentTypeLabel } = useToolMessages(
    createQrCodeToolMessages,
    t,
  );
  const {
    config,
    logoState,
    parseResult,
    parseLoading,
    parseError,
    generateResult,
    generateError,
    copyText,
  } = useQrCodeToolContext();
  const qrContainerRef = useRef<HTMLDivElement | null>(null);
  const qrInstanceRef = useRef<QRCodeStyling | null>(null);
  const [previewError, setPreviewError] = useState<{
    options: object;
    message: string;
  } | null>(null);
  const previewOptions = useMemo(() => {
    if (!generateResult) {
      return null;
    }

    return createQrStylingOptions(config, generateResult.payload, logoState);
  }, [config, generateResult, logoState]);
  const previewErrorMessage =
    previewError?.options === previewOptions ? previewError.message : "";
  const displayedGenerateError = generateError || previewErrorMessage;

  useEffect(() => {
    if (
      config.mode !== "generate" ||
      !previewOptions ||
      !qrContainerRef.current
    ) {
      return;
    }

    const container = qrContainerRef.current;
    let qrInstance: QRCodeStyling;

    try {
      // 页面预览时固定尺寸，导出仍使用用户配置的尺寸。
      qrInstance = new QRCodeStyling({
        ...previewOptions,
        width: DEFAULT_QR_CODE_TOOL_CONFIG.size,
        height: DEFAULT_QR_CODE_TOOL_CONFIG.size,
      });

      container.innerHTML = "";
      qrInstance.append(container);
      qrInstanceRef.current = qrInstance;
    } catch (error) {
      container.innerHTML = "";
      qrInstanceRef.current = null;
      const errorMessage = getQrRenderErrorMessage(error, t);
      const updateErrorTimer = window.setTimeout(() => {
        setPreviewError({
          options: previewOptions,
          message: errorMessage,
        });
      }, 0);

      return () => {
        window.clearTimeout(updateErrorTimer);
      };
    }

    return () => {
      if (qrInstanceRef.current === qrInstance) {
        qrInstanceRef.current = null;
      }

      container.innerHTML = "";
    };
  }, [DEFAULT_QR_CODE_TOOL_CONFIG.size, config.mode, previewOptions, t]);

  const handleDownloadImage = async () => {
    if (!previewOptions) {
      return;
    }

    try {
      const qrInstance = new QRCodeStyling(previewOptions);
      const blob = await qrInstance.getRawData(config.downloadFormat);

      if (!(blob instanceof Blob)) {
        toast.error(
          t(
            "qr-code-tool:theCurrentBrowserDidNotReturnTheDownloadable",
            "当前浏览器未返回可下载的二维码数据。",
          ),
        );
        return;
      }

      downloadBlob(
        blob,
        `${createQrFileName(config)}.${config.downloadFormat}`,
      );
      toast.success(
        t(
          "qr-code-tool:downloadedTheQrCodeAs",
          "二维码已下载为 {{downloadFormat}}。",
          { downloadFormat: config.downloadFormat.toUpperCase() },
        ),
      );
    } catch (error) {
      toast.error(getQrRenderErrorMessage(error, t));
    }
  };

  const handleCopyImage = async () => {
    if (!previewOptions) {
      return;
    }

    if (!("ClipboardItem" in window) || !navigator.clipboard.write) {
      toast.error(
        t(
          "qr-code-tool:useDownloadToSaveTheImageInThis",
          "当前浏览器不支持直接复制图片，请改用下载。",
        ),
      );
      return;
    }

    let blob: Blob;

    try {
      const qrInstance = new QRCodeStyling(previewOptions);
      const rawData = await qrInstance.getRawData("png");

      if (!(rawData instanceof Blob)) {
        toast.error(
          t(
            "qr-code-tool:theCurrentBrowserDidNotReturnAReplicable",
            "当前浏览器未返回可复制的二维码图片。",
          ),
        );
        return;
      }

      blob = rawData;
    } catch (error) {
      toast.error(getQrRenderErrorMessage(error, t));
      return;
    }

    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          [createImageMimeType("png")]: blob,
        }),
      ]);
      toast.success(
        t(
          "qr-code-tool:aTwoDimensionalPictureHasBeenCopiedTo",
          "二维码图片已复制到剪贴板。",
        ),
      );
    } catch {
      toast.error(
        t(
          "qr-code-tool:couldNotCopyTheImageCheckClipboardPermissions",
          "复制图片失败，请确认浏览器是否允许剪贴板图片写入。",
        ),
      );
    }
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>
          {config.mode === "generate"
            ? t("qr-code-tool:label2dPreview", "二维码预览")
            : t("qr-code-tool:scanResult", "解析结果")}
        </CardTitle>
        <CardDescription>
          {config.mode === "generate"
            ? t(
                "qr-code-tool:aRealTimePreviewOfThe2dCode",
                "实时预览二维码、风险提示和结构化内容，并支持下载图片或复制原始值。",
              )
            : t(
                "qr-code-tool:displaysTwoDimensionalPicturesRecognitionResultsStructuredFields",
                "展示二维码图片、识别结果、结构化字段和可直接执行的快捷动作。",
              )}
        </CardDescription>
        <CardAction>
          {generateResult && !previewErrorMessage && (
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => {
                  void handleCopyImage();
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                {t("qr-code-tool:copyImage", "复制图片")}
              </Button>
              <Button
                onClick={() => {
                  void handleDownloadImage();
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                {t("qr-code-tool:downloadImage", "下载图片")}
              </Button>
              <Button
                onClick={() => {
                  void copyText(
                    generateResult.payload,
                    t(
                      "qr-code-tool:theOriginal2DimensionalContentHasBeenCopied",
                      "二维码原始内容已复制到剪贴板。",
                    ),
                  );
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                {t("qr-code-tool:copyOriginalContent", "复制原始内容")}
              </Button>
            </div>
          )}
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4">
        {config.mode === "generate" ? (
          <>
            {displayedGenerateError && (
              <ToolErrorState
                message={displayedGenerateError}
                title={t(
                  "qr-code-tool:unableToGenerate2dCodeForTheTime",
                  "暂时无法生成二维码",
                )}
              />
            )}

            {!displayedGenerateError && !generateResult && (
              <ToolEmptyState
                description={t(
                  "qr-code-tool:afterTheLeftHandContentConfigurationTheTwo",
                  "左侧补全内容配置后，二维码会自动生成在这里。",
                )}
                title={t(
                  "qr-code-tool:noTwoDimensionalCodeToPreview",
                  "还没有可预览的二维码",
                )}
              />
            )}

            {generateResult && !previewErrorMessage && (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="font-medium">
                        {t("qr-code-tool:current2dCode", "当前二维码")}
                      </div>
                      <Badge variant="secondary">
                        {getContentTypeLabel(config.contentType)}
                      </Badge>
                      <Badge variant="outline">
                        {t(
                          "qr-code-tool:errorCorrection",
                          "容错 {{errorCorrectionLevel}}",
                          { errorCorrectionLevel: config.errorCorrectionLevel },
                        )}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {t(
                        "qr-code-tool:payloadLengthComplexity",
                        "内容长度 {{payloadLength}}，复杂度 {{estimatedComplexity}}。",
                        {
                          payloadLength: generateResult.payloadLength,
                          estimatedComplexity:
                            generateResult.estimatedComplexity,
                        },
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-4">
                  <div className="rounded-lg border bg-muted/20 p-4">
                    <div className="text-sm font-medium">
                      {t("qr-code-tool:label2dPreview", "二维码预览")}
                    </div>
                    <div
                      className={cn(
                        "mt-3 flex min-h-90 items-center justify-center rounded-2xl p-4",
                        config.transparentBackground
                          ? "bg-[linear-gradient(45deg,#f3f4f6_25%,transparent_25%,transparent_75%,#f3f4f6_75%,#f3f4f6),linear-gradient(45deg,#f3f4f6_25%,transparent_25%,transparent_75%,#f3f4f6_75%,#f3f4f6)] bg-size-[24px_24px] bg-position-[0_0,12px_12px] dark:bg-[linear-gradient(45deg,#1f2937_25%,transparent_25%,transparent_75%,#1f2937_75%,#1f2937),linear-gradient(45deg,#1f2937_25%,transparent_25%,transparent_75%,#1f2937_75%,#1f2937)]"
                          : "",
                      )}
                    >
                      <div data-testid="qr-preview" ref={qrContainerRef} />
                    </div>
                    <p className="mt-3 text-xs text-muted-foreground">
                      {config.transparentBackground
                        ? t(
                            "qr-code-tool:theCheckerboardShowsTransparentAreas",
                            "当前预览使用棋盘格底板，方便观察透明背景效果。",
                          )
                        : t(
                            "qr-code-tool:thePreviewMatchesTheDownloadedImage",
                            "当前预览与下载样式保持一致。",
                          )}
                    </p>
                  </div>

                  <div className="space-y-4">
                    {generateResult.warnings.length > 0 && (
                      <Alert className="max-w-md border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-50">
                        <AlertTriangleIcon />
                        <AlertTitle>
                          {t("qr-code-tool:readabilityTips", "可读性提示")}
                        </AlertTitle>
                        <AlertDescription>
                          <ul>
                            {generateResult.warnings.map((warning) => (
                              <li key={warning}>{warning}</li>
                            ))}
                          </ul>
                        </AlertDescription>
                      </Alert>
                    )}

                    <div className="rounded-lg border p-4">
                      <div className="text-sm font-medium">
                        {t("qr-code-tool:structuredContent", "结构化内容")}
                      </div>
                      <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                        {generateResult.parsed.fields.map((field) => (
                          <div key={`${field.label}-${field.value}`}>
                            <div className="text-muted-foreground">
                              {field.label}
                            </div>
                            <div className="break-all">{field.value}</div>
                          </div>
                        ))}
                        <div>
                          <div className="text-muted-foreground">
                            {t("qr-code-tool:imageFormat", "图片格式")}
                          </div>
                          <div>{config.downloadFormat.toUpperCase()}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">
                            {t("qr-code-tool:logoStatus", "Logo 状态")}
                          </div>
                          <div>
                            {logoState
                              ? logoState.name
                              : t("qr-code-tool:notAdded", "未添加")}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border p-4">
                      <div className="text-sm font-medium">
                        {t("qr-code-tool:originalContent", "原始编码内容")}
                      </div>
                      <Textarea
                        className="mt-3 min-h-40 font-mono text-xs"
                        readOnly
                        value={generateResult.payload}
                      />
                    </div>
                  </div>
                </div>
              </>
            )}
          </>
        ) : (
          <>
            {parseError && (
              <ToolErrorState
                message={parseError}
                title={t(
                  "qr-code-tool:label2dDecodingFailed",
                  "二维码解析失败",
                )}
              />
            )}

            {!parseResult && !parseLoading && !parseError && (
              <ToolEmptyState
                description={t(
                  "qr-code-tool:thisDisplaysTheRecognisedContentWhenTwoDimensional",
                  "左侧上传或粘贴二维码图片后，这里会展示识别出的内容。",
                )}
                title={t("qr-code-tool:noScanResultYet", "还没有解析结果")}
              />
            )}

            {parseLoading && (
              <ToolLoadingState
                message={t(
                  "qr-code-tool:readingPicturesAndTryingToIdentifyTwoDimensional",
                  "正在读取图片并尝试识别二维码，请稍候。",
                )}
              />
            )}

            {parseResult && (
              <>
                <Alert>
                  <AlertTitle>
                    {t("qr-code-tool:scanComplete", "识别完成")}
                  </AlertTitle>
                  <AlertDescription>
                    {t(
                      "qr-code-tool:scannedAtContentType",
                      "已于 {{scannedAt}} 完成解析，识别类型为 “{{title}}”。",
                      {
                        scannedAt: formatScannedAt(parseResult.scannedAt, t),
                        title: parseResult.parsed.title,
                      },
                    )}
                  </AlertDescription>
                </Alert>

                {parseResult.warnings.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
                    <div className="font-medium text-amber-800 dark:text-amber-200">
                      {t("qr-code-tool:scanningTips", "解析提示")}
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-amber-700 dark:text-amber-300">
                      {parseResult.warnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid gap-4">
                  <div className="rounded-xl border p-4">
                    <div className="text-sm font-medium">
                      {t("qr-code-tool:originalImage", "原图预览")}
                    </div>
                    <div className="mt-3 rounded-2xl border bg-muted/20 p-3">
                      <Image
                        alt={t(
                          "qr-code-tool:label2DParsingPreview",
                          "二维码解析预览",
                        )}
                        className="w-full rounded-xl object-contain"
                        height={parseResult.height}
                        src={parseResult.imageDataUrl}
                        unoptimized
                        width={parseResult.width}
                      />
                    </div>
                    <div className="mt-3 grid gap-2 text-sm">
                      <div>
                        <div className="text-muted-foreground">
                          {t("qr-code-tool:fileName", "文件名")}
                        </div>
                        <div className="break-all">{parseResult.imageName}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">
                          {t("qr-code-tool:imageSize", "图片大小")}
                        </div>
                        <div>{formatFileSize(parseResult.imageSize)}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">
                          {t("qr-code-tool:imageDimensions", "解析尺寸")}
                        </div>
                        <div>
                          {parseResult.width} × {parseResult.height}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-xl border p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="font-medium">
                              {parseResult.parsed.title}
                            </div>
                            <Badge variant="secondary">
                              {parseResult.parsed.type}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {parseResult.parsed.description}
                          </p>
                        </div>
                        <Button
                          onClick={() => {
                            void copyText(
                              parseResult.rawValue,
                              t(
                                "qr-code-tool:theOriginal2DimensionalContentHasBeenCopied",
                                "二维码原始内容已复制到剪贴板。",
                              ),
                            );
                          }}
                          size="sm"
                          type="button"
                          variant="outline"
                        >
                          {t(
                            "qr-code-tool:copyOriginalContent",
                            "复制原始内容",
                          )}
                        </Button>
                      </div>

                      <div className="mt-4 grid gap-3 text-sm md:grid-cols-2">
                        {parseResult.parsed.fields.map((field) => (
                          <div key={`${field.label}-${field.value}`}>
                            <div className="text-muted-foreground">
                              {field.label}
                            </div>
                            <div className="break-all">{field.value}</div>
                          </div>
                        ))}
                      </div>

                      {parseResult.parsed.actions.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {parseResult.parsed.actions.map((action) => (
                            <Button
                              key={`${action.label}-${action.href}`}
                              onClick={() => {
                                window.open(
                                  action.href,
                                  "_blank",
                                  "noopener,noreferrer",
                                );
                              }}
                              size="sm"
                              type="button"
                              variant="outline"
                            >
                              {action.label}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* <div className="rounded-xl border p-4"> */}
                    <div className="text-sm font-medium">
                      {t("qr-code-tool:originalContent", "原始编码内容")}
                    </div>
                    <Textarea
                      className="mt-3 min-h-45 font-mono text-xs"
                      readOnly
                      value={parseResult.rawValue}
                    />
                    {/* </div> */}
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default ResultPanel;
