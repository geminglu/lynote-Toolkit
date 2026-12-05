"use client";

import { sourceT } from "@/lib/source-translation";
import { useToolMessages } from "@/lib/use-tool-messages";
import type { TFunction } from "i18next";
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
import { Textarea } from "lynote-ui/textarea";
import type { FC } from "react";
import { createBase64ToolMessages } from "../utils";

import {
  ToolEmptyState,
  ToolErrorState,
  ToolLoadingState,
} from "@/components/ToolState";

import { useT } from "next-i18next/client";
import { useBase64ToolContext } from "../hooks/useBase64ToolContext";
import { formatFileSize } from "../utils";

function formatGeneratedAt(timestamp: number, t: TFunction = sourceT) {
  return new Intl.DateTimeFormat(t("common:languageCode", "zh-CN"), {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(timestamp);
}

function formatLastModified(timestamp: number, t: TFunction = sourceT) {
  return new Intl.DateTimeFormat(t("common:languageCode", "zh-CN"), {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(timestamp);
}

const ResultPanel: FC = () => {
  const { t } = useT();
  const { getInputModeLabel, getOutputModeLabel } = useToolMessages(
    createBase64ToolMessages,
    t,
  );
  const { result, error, loading, copyOutput, downloadOutput } =
    useBase64ToolContext();
  const primaryOutput = result?.outputs.find(
    (item) => item.id === result.primaryOutputId,
  );
  const secondaryOutputs =
    result?.outputs.filter((item) => item.id !== result.primaryOutputId) ?? [];

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{t("base64-tool:outcomes", "处理结果")}</CardTitle>
        <CardDescription>
          {t(
            "base64-tool:displaysMainOutputAdditionalViewBytePreviewAnd",
            "展示主输出、附加视图、字节预览和 Data URL / 文件元信息，支持分项复制与下载。",
          )}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <ToolErrorState
            message={error}
            title={t("base64-tool:processFailed", "处理失败")}
          />
        )}

        {!result && !loading && !error && (
          <ToolEmptyState
            description={t(
              "base64-tool:ifYouEnterTextOnTheLeftBase64",
              "左侧输入文本、Base64、Data URL 或选择文件后，结果会自动出现在这里。",
            )}
            title={t("base64-tool:iHavenTGotItWorkedOut", "还没有处理结果")}
          />
        )}

        {loading && (
          <ToolLoadingState
            message={t(
              "base64-tool:processingTheCurrentInputPleaseWaitFileMode",
              "正在处理当前输入，请稍候。文件模式会先在浏览器本地读取原始字节。",
            )}
          />
        )}

        {result && !loading && primaryOutput && (
          <>
            <Alert>
              <AlertTitle>
                {t(
                  "base64-tool:currentResultWillNotBeSavedAutomatically",
                  "当前结果不会自动保存",
                )}
              </AlertTitle>
              <AlertDescription>
                {t(
                  "base64-tool:generatedAt",
                  "{{summary}}。生成时间 {{generatedAt}}。",
                  {
                    summary: result.summary,
                    generatedAt: formatGeneratedAt(result.generatedAt, t),
                  },
                )}
              </AlertDescription>
            </Alert>

            {result.warnings.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-sm">
                <div className="font-medium text-amber-700">
                  {t("base64-tool:debugHints", "调试提示")}
                </div>
                <ul className="mt-2 space-y-1 text-xs text-amber-700">
                  {result.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-xl border p-4">
              <div className="text-sm font-medium">
                {t("base64-tool:addressingOverview", "处理概览")}
              </div>
              <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                <div>
                  <div className="text-muted-foreground">
                    {t("base64-tool:inputMode", "输入模式")}
                  </div>
                  <div>{getInputModeLabel(result.inputMode)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("base64-tool:mainOutput", "主输出")}
                  </div>
                  <div>{getOutputModeLabel(result.outputMode)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("base64-tool:byteLength", "字节长度")}
                  </div>
                  <div>{result.byteLength}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("base64-tool:lines", "行数")}
                  </div>
                  <div>{result.lineCount}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("base64-tool:textReadability", "文本可读性")}
                  </div>
                  <div>
                    {result.canDecodeText
                      ? t(
                          "base64-tool:showableByCurrentCharacterset",
                          "可按当前字符集展示",
                        )
                      : t("base64-tool:suggestedViewHex", "建议查看 Hex")}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("base64-tool:contentTypeConjecture", "内容类型推测")}
                  </div>
                  <div>{result.detectedBinaryKind}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t(
                      "base64-tool:whetherBase64ContainsAReplacementPosition",
                      "标准 Base64 是否含补位",
                    )}
                  </div>
                  <div>
                    {result.containsPadding
                      ? t("base64-tool:yes", "是")
                      : t("base64-tool:yes2", "否")}
                  </div>
                </div>
              </div>
            </div>

            {result.file && (
              <div className="rounded-xl border p-4">
                <div className="text-sm font-medium">
                  {t("base64-tool:fileMetainfo", "文件元信息")}
                </div>
                <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                  <div>
                    <div className="text-muted-foreground">
                      {t("base64-tool:fileName", "文件名")}
                    </div>
                    <div className="break-all">{result.file.name}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      {t("base64-tool:size", "大小")}
                    </div>
                    <div>{formatFileSize(result.file.size)}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      {t("base64-tool:mimeType", "MIME 类型")}
                    </div>
                    <div>
                      {result.file.type || t("base64-tool:unknown", "未知")}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      {t("base64-tool:lastModifiedTime", "最后修改时间")}
                    </div>
                    <div>{formatLastModified(result.file.lastModified, t)}</div>
                  </div>
                </div>
              </div>
            )}

            {result.dataUrl && (
              <div className="rounded-xl border p-4">
                <div className="text-sm font-medium">
                  {t("base64-tool:dataUrlInformation", "Data URL 信息")}
                </div>
                <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                  <div>
                    <div className="text-muted-foreground">
                      {t("base64-tool:header", "Header")}
                    </div>
                    <div className="break-all">{result.dataUrl.header}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      {t("base64-tool:mimeType", "MIME 类型")}
                    </div>
                    <div>{result.dataUrl.mimeType}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      {t("base64-tool:whetherBase64Loads", "是否 Base64 负载")}
                    </div>
                    <div>
                      {result.dataUrl.isBase64
                        ? t("base64-tool:yes", "是")
                        : t("base64-tool:yes2", "否")}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      {t("base64-tool:payloadLength", "Payload 长度")}
                    </div>
                    <div>{result.dataUrl.payloadLength}</div>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3 rounded-xl border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="font-medium">{primaryOutput.title}</div>
                    <Badge variant="secondary">
                      {t("base64-tool:mainOutput", "主输出")}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {primaryOutput.description}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => {
                      void copyOutput(primaryOutput.id);
                    }}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    {t("base64-tool:copyResults", "复制结果")}
                  </Button>
                  <Button
                    onClick={() => {
                      downloadOutput(primaryOutput.id);
                    }}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    {t("base64-tool:downloadResults", "下载结果")}
                  </Button>
                </div>
              </div>
              <Textarea
                className="min-h-[180px] font-mono text-xs"
                readOnly
                value={primaryOutput.value}
              />
            </div>

            <div className="rounded-xl border p-4">
              <div className="text-sm font-medium">
                {t("base64-tool:bytesPreview", "字节预览")}
              </div>
              <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                <div>
                  <div className="text-muted-foreground">
                    {t("base64-tool:base64", "标准 Base64")}
                  </div>
                  <Textarea
                    className="mt-2 min-h-[120px] font-mono text-xs"
                    readOnly
                    value={result.normalizedBase64}
                  />
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("base64-tool:base64url", "Base64URL")}
                  </div>
                  <Textarea
                    className="mt-2 min-h-[120px] font-mono text-xs"
                    readOnly
                    value={result.normalizedBase64Url}
                  />
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("base64-tool:textPreview", "文本预览")}
                  </div>
                  <Textarea
                    className="mt-2 min-h-[120px] font-mono text-xs"
                    readOnly
                    value={result.textPreview}
                  />
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("base64-tool:hexPreview", "Hex 预览")}
                  </div>
                  <Textarea
                    className="mt-2 min-h-[120px] font-mono text-xs"
                    readOnly
                    value={result.hexPreview}
                  />
                </div>
              </div>
              {result.bytePreviewRows.length > 0 && (
                <div className="mt-4 space-y-2">
                  <div className="text-sm font-medium">
                    {t("base64-tool:firstBytes", "前 {{val}} bytes", {
                      val: result.bytePreviewRows.length * 16,
                    })}
                  </div>
                  <div className="overflow-x-auto rounded-lg border bg-muted/20 p-3">
                    <div className="min-w-[540px] space-y-1 font-mono text-xs">
                      {result.bytePreviewRows.map((row) => (
                        <div
                          className="grid grid-cols-[64px_1fr_180px] gap-3"
                          key={row.offset}
                        >
                          <span className="text-muted-foreground">
                            {row.offset}
                          </span>
                          <span>{row.hex}</span>
                          <span>{row.ascii}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {result.asciiPreview && (
                    <p className="text-xs text-muted-foreground">
                      {t(
                        "base64-tool:asciiPreview",
                        "ASCII 预览：{{asciiPreview}}",
                        { asciiPreview: result.asciiPreview },
                      )}
                    </p>
                  )}
                </div>
              )}
            </div>

            {secondaryOutputs.map((output) => (
              <div className="space-y-3 rounded-xl border p-4" key={output.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-2">
                    <div className="font-medium">{output.title}</div>
                    <p className="text-sm text-muted-foreground">
                      {output.description}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={() => {
                        void copyOutput(output.id);
                      }}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      {t("base64-tool:copy", "复制")}
                    </Button>
                    <Button
                      onClick={() => {
                        downloadOutput(output.id);
                      }}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      {t("base64-tool:download", "下载")}
                    </Button>
                  </div>
                </div>
                <Textarea
                  className="min-h-[140px] font-mono text-xs"
                  readOnly
                  value={output.value}
                />
              </div>
            ))}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default ResultPanel;
