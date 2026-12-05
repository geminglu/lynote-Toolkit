"use client";

import { sourceT } from "@/lib/source-translation";
import { useToolMessages } from "@/lib/use-tool-messages";
import { cn } from "@/lib/utils";
import type { TFunction } from "i18next";
import { AlertTriangleIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "lynote-ui/alert";
import { Badge } from "lynote-ui/badge";
import { Button } from "lynote-ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "lynote-ui/card";
import { toast } from "lynote-ui/sonner";
import { Textarea } from "lynote-ui/textarea";
import Image from "next/image";
import type { FC } from "react";
import { createBarcodeToolMessages } from "../utils";

import {
  ToolEmptyState,
  ToolErrorState,
  ToolLoadingState,
} from "@/components/ToolState";

import { useT } from "next-i18next/client";
import { useBarcodeToolContext } from "../hooks/useBarcodeToolContext";
import {
  createBarcodeFileName,
  dataUrlToBlob,
  downloadBlob,
  formatFileSize,
  svgStringToBlob,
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

/**
 * 条形码预览与结果面板。
 */
const ResultPanel: FC = () => {
  const { t } = useT();
  const { getSymbologyMeta } = useToolMessages(createBarcodeToolMessages, t);
  const {
    config,
    generateResult,
    generateError,
    parseResult,
    parseLoading,
    parseError,
    copyText,
  } = useBarcodeToolContext();

  const symbologyMeta = getSymbologyMeta(config.symbology);

  const handleDownloadImage = () => {
    if (!generateResult) {
      return;
    }

    const filename = `${createBarcodeFileName(config)}.${config.downloadFormat}`;

    if (config.downloadFormat === "svg") {
      downloadBlob(svgStringToBlob(generateResult.svgMarkup), filename);
    } else {
      downloadBlob(dataUrlToBlob(generateResult.pngDataUrl), filename);
    }

    toast.success(
      t(
        "barcode-tool:downloadedTheBarcodeAs",
        "条形码已下载为 {{downloadFormat}}。",
        { downloadFormat: config.downloadFormat.toUpperCase() },
      ),
    );
  };

  const handleCopyImage = async () => {
    if (!generateResult) {
      return;
    }

    if (!("ClipboardItem" in window) || !navigator.clipboard.write) {
      toast.error(
        t(
          "barcode-tool:useDownloadToSaveTheImageInThis",
          "当前浏览器不支持直接复制图片，请改用下载。",
        ),
      );
      return;
    }

    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "image/png": dataUrlToBlob(generateResult.pngDataUrl),
        }),
      ]);
      toast.success(
        t("barcode-tool:barcodeImageCopied", "条形码图片已复制到剪贴板。"),
      );
    } catch {
      toast.error(
        t(
          "barcode-tool:couldNotCopyTheImageCheckClipboardPermissions",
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
            ? t("barcode-tool:barcodePreview", "条形码预览")
            : t("barcode-tool:scanResult", "解析结果")}
        </CardTitle>
        <CardDescription>
          {config.mode === "generate"
            ? t(
                "barcode-tool:previewTheSelectedFormatDownloadAnImageOr",
                "实时预览所选码制的渲染效果与提示，并支持下载图片或复制原始值。",
              )
            : t(
                "barcode-tool:inspectTheSourceImageDetectedFormatAndDecoded",
                "展示条形码图片、识别出的码制和原始字符串，便于复核或继续处理。",
              )}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {config.mode === "generate" ? (
          <>
            {generateError && (
              <ToolErrorState
                message={generateError}
                title={t(
                  "barcode-tool:couldNotGenerateBarcode",
                  "暂时无法生成条形码",
                )}
              />
            )}

            {!generateError && !generateResult && (
              <ToolEmptyState
                description={t(
                  "barcode-tool:selectAFormatAndEnterContentToGenerate",
                  "左侧选择码制并输入内容后，条形码会自动生成在这里。",
                )}
                title={t(
                  "barcode-tool:noBarcodeToPreview",
                  "还没有可预览的条形码",
                )}
              />
            )}

            {generateResult && (
              <div className="rounded-xl border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="font-medium">
                        {t("barcode-tool:currentBarcode", "当前条形码")}
                      </div>
                      <Badge variant="secondary">{symbologyMeta.label}</Badge>
                      <Badge variant="outline">
                        {symbologyMeta.linear
                          ? t("barcode-tool:linearBarcode", "一维码")
                          : t("barcode-tool:label2dBarcode", "二维码")}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {t(
                        "barcode-tool:contentLengthOutputSize",
                        "内容长度 {{length}}，输出尺寸 {{width}} × {{height}}。",
                        {
                          length: generateResult.text.length,
                          width: generateResult.width,
                          height: generateResult.height,
                        },
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={() => {
                        void handleCopyImage();
                      }}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      {t("barcode-tool:copyImage", "复制图片")}
                    </Button>
                    <Button
                      onClick={handleDownloadImage}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      {t("barcode-tool:downloadImage", "下载图片")}
                    </Button>
                    <Button
                      onClick={() => {
                        void copyText(
                          generateResult.text,
                          t(
                            "barcode-tool:barcodeContentCopied",
                            "条形码原始内容已复制到剪贴板。",
                          ),
                        );
                      }}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      {t("barcode-tool:copyOriginalContent", "复制原始内容")}
                    </Button>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
                  <div className="rounded-2xl border bg-muted/20 p-4">
                    <div className="text-sm font-medium">
                      {t("barcode-tool:preview", "渲染预览")}
                    </div>
                    <div
                      className={cn(
                        "mt-3 flex min-h-[240px] items-center justify-center rounded-2xl border p-4",
                        config.transparentBackground
                          ? "bg-[linear-gradient(45deg,#f3f4f6_25%,transparent_25%,transparent_75%,#f3f4f6_75%,#f3f4f6),linear-gradient(45deg,#f3f4f6_25%,transparent_25%,transparent_75%,#f3f4f6_75%,#f3f4f6)] bg-size-[24px_24px] bg-position-[0_0,12px_12px] dark:bg-[linear-gradient(45deg,#1f2937_25%,transparent_25%,transparent_75%,#1f2937_75%,#1f2937),linear-gradient(45deg,#1f2937_25%,transparent_25%,transparent_75%,#1f2937_75%,#1f2937)]"
                          : "",
                      )}
                    >
                      <Image
                        alt={t(
                          "barcode-tool:barcodePreview2",
                          "{{label}} 条形码预览",
                          { label: symbologyMeta.label },
                        )}
                        className="max-h-[320px] w-auto max-w-full object-contain"
                        height={generateResult.height}
                        src={generateResult.pngDataUrl}
                        unoptimized
                        width={generateResult.width}
                      />
                    </div>
                    <p className="mt-3 text-xs text-muted-foreground">
                      {config.transparentBackground
                        ? t(
                            "barcode-tool:theCheckerboardShowsTransparentAreas",
                            "当前预览使用棋盘格底板，方便观察透明背景效果。",
                          )
                        : t(
                            "barcode-tool:thePreviewMatchesTheDownloadedImage",
                            "当前预览与下载样式保持一致。",
                          )}
                    </p>
                  </div>

                  <div className="space-y-4">
                    {generateResult.warnings.length > 0 && (
                      <Alert className="border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-50">
                        <AlertTriangleIcon />
                        <AlertTitle>
                          {t("barcode-tool:readabilityTips", "可读性提示")}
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

                    <div className="rounded-xl border p-4">
                      <div className="text-sm font-medium">
                        {t("barcode-tool:details", "基础信息")}
                      </div>
                      <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                        <div>
                          <div className="text-muted-foreground">
                            {t("barcode-tool:barcodeFormat", "码制")}
                          </div>
                          <div>{symbologyMeta.label}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">
                            {t("barcode-tool:scale", "缩放倍数")}
                          </div>
                          <div>×{config.scale}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">
                            {t("barcode-tool:imageFormat", "图片格式")}
                          </div>
                          <div>{config.downloadFormat.toUpperCase()}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">
                            {t("barcode-tool:background", "背景")}
                          </div>
                          <div>
                            {config.transparentBackground
                              ? t("barcode-tool:transparent", "透明")
                              : config.backgroundColor.toUpperCase()}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border p-4">
                      <div className="text-sm font-medium">
                        {t("barcode-tool:originalContent", "原始编码内容")}
                      </div>
                      <Textarea
                        className="mt-3 min-h-[120px] font-mono text-xs"
                        readOnly
                        value={generateResult.text}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            {parseError && (
              <ToolErrorState
                message={parseError}
                title={t("barcode-tool:barcodeScanFailed", "条形码解析失败")}
              />
            )}

            {!parseResult && !parseLoading && !parseError && (
              <ToolEmptyState
                description={t(
                  "barcode-tool:uploadOrPasteABarcodeImageToSee",
                  "左侧上传或粘贴条形码图片后，这里会展示识别出的码制和内容。",
                )}
                title={t("barcode-tool:noScanResultYet", "还没有解析结果")}
              />
            )}

            {parseLoading && (
              <ToolLoadingState
                message={t(
                  "barcode-tool:readingTheImageAndLookingForABarcode",
                  "正在读取图片并尝试识别条形码，请稍候。",
                )}
              />
            )}

            {parseResult && (
              <>
                <Alert>
                  <AlertTitle>
                    {t("barcode-tool:scanComplete", "识别完成")}
                  </AlertTitle>
                  <AlertDescription>
                    {t(
                      "barcode-tool:scannedAtDetectedFormat",
                      "已于 {{scannedAt}} 完成解析，识别码制为 “{{format}}”。",
                      {
                        scannedAt: formatScannedAt(parseResult.scannedAt, t),
                        format: parseResult.format,
                      },
                    )}
                  </AlertDescription>
                </Alert>

                {parseResult.warnings.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
                    <div className="font-medium text-amber-800 dark:text-amber-200">
                      {t("barcode-tool:scanningTips", "解析提示")}
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-amber-700 dark:text-amber-300">
                      {parseResult.warnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
                  <div className="rounded-xl border p-4">
                    <div className="text-sm font-medium">
                      {t("barcode-tool:originalImage", "原图预览")}
                    </div>
                    <div className="mt-3 rounded-2xl border bg-muted/20 p-3">
                      <Image
                        alt={t(
                          "barcode-tool:scannedBarcodePreview",
                          "条形码解析预览",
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
                          {t("barcode-tool:fileName", "文件名")}
                        </div>
                        <div className="break-all">{parseResult.imageName}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">
                          {t("barcode-tool:imageSize", "图片大小")}
                        </div>
                        <div>{formatFileSize(parseResult.imageSize)}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">
                          {t("barcode-tool:imageDimensions", "解析尺寸")}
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
                              {t("barcode-tool:detectedFormat", "识别码制")}
                            </div>
                            <Badge variant="secondary">
                              {parseResult.format}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {t(
                              "barcode-tool:theStandardFormatNameReportedByZxing",
                              "ZXing 解析得到的标准码制名称，可作为联调和对账依据。",
                            )}
                          </p>
                        </div>
                        <Button
                          onClick={() => {
                            void copyText(
                              parseResult.rawValue,
                              t(
                                "barcode-tool:barcodeContentCopied",
                                "条形码原始内容已复制到剪贴板。",
                              ),
                            );
                          }}
                          size="sm"
                          type="button"
                          variant="outline"
                        >
                          {t(
                            "barcode-tool:copyOriginalContent",
                            "复制原始内容",
                          )}
                        </Button>
                      </div>
                    </div>

                    <div className="rounded-xl border p-4">
                      <div className="text-sm font-medium">
                        {t("barcode-tool:originalContent", "原始编码内容")}
                      </div>
                      <Textarea
                        className="mt-3 min-h-[180px] font-mono text-xs"
                        readOnly
                        value={parseResult.rawValue}
                      />
                    </div>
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
