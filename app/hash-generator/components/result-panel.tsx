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
import { createHashGeneratorMessages } from "../utils";

import {
  ToolEmptyState,
  ToolErrorState,
  ToolLoadingState,
} from "@/components/ToolState";

import { useT } from "next-i18next/client";
import { useHashGeneratorContext } from "../hooks/useHashGeneratorContext";
import { formatFileSize, getEncodingLabel } from "../utils";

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
  const { getAlgorithmLabel, getModeLabel } = useToolMessages(
    createHashGeneratorMessages,
    t,
  );
  const { config, result, error, loading, copyOutput, downloadOutput } =
    useHashGeneratorContext();

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{t("hash-generator:generateResults", "生成结果")}</CardTitle>
        <CardDescription>
          {t(
            "hash-generator:supportsCopyingDownloadingAndDisplaysItemByItem",
            "支持复制、下载，并在提供原哈希值时显示逐项比对结果。",
          )}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <ToolErrorState
            message={error}
            title={t("hash-generator:generatingFailed", "生成失败")}
          />
        )}

        {!result && !loading && !error && (
          <ToolEmptyState
            description={t(
              "hash-generator:leftConfirmsInputAndAlgorithmsAndClickGenerates",
              "左侧确认输入和算法后点击“生成”，结果只会保留在当前页面会话中。",
            )}
            title={t("hash-generator:noResultsYet", "还没有生成结果")}
          />
        )}

        {loading && (
          <ToolLoadingState
            message={t(
              "hash-generator:calculatingFilesAreProcessedLocallyInChunks",
              "正在计算 {{val}}，请稍候。文件模式会按分块方式在浏览器本地处理。",
              {
                val:
                  config.mode === "hmac"
                    ? t("hmac2", "HMAC")
                    : t("key199", "结果"),
              },
            )}
          />
        )}

        {result && (
          <>
            <Alert>
              <AlertTitle>
                {t(
                  "hash-generator:currentResultWillNotBeSavedAutomatically",
                  "当前结果不会自动保存",
                )}
              </AlertTitle>
              <AlertDescription>
                {t(
                  "hash-generator:generatedAt",
                  "{{summary}}。生成时间 {{generatedAt}}。",
                  {
                    summary: result.summary,
                    generatedAt: formatGeneratedAt(result.generatedAt, t),
                  },
                )}
              </AlertDescription>
            </Alert>

            <div className="rounded-xl border p-4">
              <div className="text-sm font-medium">
                {t("hash-generator:enterMetaInformation", "输入元信息")}
              </div>
              <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                <div>
                  <div className="text-muted-foreground">
                    {t("hash-generator:calculatingMode", "计算模式")}
                  </div>
                  <div>{getModeLabel(result.mode)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("hash-generator:typeOfInput", "输入类型")}
                  </div>
                  <div>
                    {result.inputType === "text"
                      ? t("hash-generator:text", "文本")
                      : t("hash-generator:singleFile", "单文件")}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("hash-generator:outputFormat", "输出格式")}
                  </div>
                  <div>{getEncodingLabel(result.encoding)}</div>
                </div>
                {typeof result.textLength === "number" && (
                  <div>
                    <div className="text-muted-foreground">
                      {t("hash-generator:textCharacters", "文本字符数")}
                    </div>
                    <div>{result.textLength}</div>
                  </div>
                )}
                {result.file && (
                  <>
                    <div>
                      <div className="text-muted-foreground">
                        {t("hash-generator:fileName", "文件名")}
                      </div>
                      <div className="break-all">{result.file.name}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">
                        {t("hash-generator:fileSize", "文件大小")}
                      </div>
                      <div>{formatFileSize(result.file.size)}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">
                        {t("hash-generator:mimeType", "MIME 类型")}
                      </div>
                      <div>
                        {result.file.type ||
                          t("hash-generator:unknown", "未知")}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">
                        {t("hash-generator:lastModifiedTime", "最后修改时间")}
                      </div>
                      <div>
                        {formatLastModified(result.file.lastModified, t)}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {result.outputs.map((output) => (
              <div className="space-y-3 rounded-xl border p-4" key={output.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="font-medium">{output.title}</div>
                      <Badge variant="outline">
                        {getAlgorithmLabel(output.algorithm)}
                      </Badge>
                      {output.compareStatus === "match" && (
                        <span className="text-sm text-emerald-600">
                          {t("hash-generator:checkingTheSame", "校验一致")}
                        </span>
                      )}
                      {output.compareStatus === "mismatch" && (
                        <span className="text-sm text-red-600">
                          {t(
                            "hash-generator:checksAreInconsistent",
                            "校验不一致",
                          )}
                        </span>
                      )}
                    </div>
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
                      variant="outline"
                    >
                      {t("hash-generator:copy", "复制")}
                    </Button>
                    <Button
                      onClick={() => {
                        downloadOutput(output.id);
                      }}
                      size="sm"
                      variant="outline"
                    >
                      {t("hash-generator:download", "下载")}
                    </Button>
                  </div>
                </div>

                <Textarea
                  className="min-h-[160px] font-mono text-xs"
                  readOnly
                  value={output.value}
                />

                {output.compareTarget && (
                  <div className="space-y-1 rounded-lg bg-muted/50 p-3 text-xs">
                    <div className="text-muted-foreground">
                      {t("hash-generator:verifyTarget", "校验目标")}
                    </div>
                    <div className="font-mono break-all">
                      {output.compareTarget}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default ResultPanel;
