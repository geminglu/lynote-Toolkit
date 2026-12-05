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
import { createUrlEncoderMessages } from "../utils";

import {
  ToolEmptyState,
  ToolErrorState,
  ToolLoadingState,
} from "@/components/ToolState";

import { useT } from "next-i18next/client";
import { useUrlToolContext } from "../hooks/useUrlToolContext";

function formatGeneratedAt(timestamp: number, t: TFunction = sourceT) {
  return new Intl.DateTimeFormat(t("common:languageCode", "zh-CN"), {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(timestamp);
}

/**
 * URL 结果面板
 */
const ResultPanel: FC = () => {
  const { t } = useT();
  const { getDetectedInputTypeLabel, getOperationLabel } = useToolMessages(
    createUrlEncoderMessages,
    t,
  );
  const { result, error, loading, copyOutput } = useUrlToolContext();

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{t("url-encoder:outcomes", "处理结果")}</CardTitle>
        <CardDescription>
          {t(
            "url-encoder:displaysDecodingResultsUrlStructuresQueryParametersAnd",
            "展示编解码结果、URL 结构、Query 参数和重组后的输出，支持分项复制。",
          )}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <ToolErrorState
            message={error}
            title={t("url-encoder:processFailed", "处理失败")}
          />
        )}

        {!result && !loading && !error && (
          <ToolEmptyState
            description={t(
              "url-encoder:clickToExecuteTheInputModeAndProcess",
              "左侧确认输入模式和处理方式后点击执行，结果只会保留在当前页面会话中。",
            )}
            title={t("url-encoder:iHavenTGotItWorkedOut", "还没有处理结果")}
          />
        )}

        {loading && (
          <ToolLoadingState
            message={t(
              "url-encoder:processingTheCurrentUrlContentPleaseWait",
              "正在处理当前 URL 内容，请稍候。",
            )}
          />
        )}

        {result && (
          <>
            <Alert>
              <AlertTitle>
                {t(
                  "url-encoder:currentResultWillNotBeSavedAutomatically",
                  "当前结果不会自动保存",
                )}
              </AlertTitle>
              <AlertDescription>
                {t(
                  "url-encoder:processedAt",
                  "{{summary}}。执行时间 {{generatedAt}}。",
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
                  {t("url-encoder:debugHints", "调试提示")}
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
                {t("url-encoder:addressingOverview", "处理概览")}
              </div>
              <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                <div>
                  <div className="text-muted-foreground">
                    {t("url-encoder:treatment", "处理方式")}
                  </div>
                  <div>{getOperationLabel(result.operation)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("url-encoder:enterIdentification", "输入识别")}
                  </div>
                  <div>
                    {getDetectedInputTypeLabel(result.detectedInputType)}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("url-encoder:numberOfParameters", "参数项数量")}
                  </div>
                  <div>{result.queryEntries.length}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t(
                      "url-encoder:whetherToIncludeStructuralInterpretation",
                      "是否含结构解析",
                    )}
                  </div>
                  <div>
                    {result.urlParts
                      ? t("url-encoder:yes", "是")
                      : t("url-encoder:yes2", "否")}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="font-medium">{result.primaryTitle}</div>
                  <p className="text-sm text-muted-foreground">
                    {result.primaryDescription}
                  </p>
                </div>
                <Button
                  onClick={() => {
                    void copyOutput("primary-result");
                  }}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  {t("url-encoder:copyResults", "复制结果")}
                </Button>
              </div>
              <Textarea
                className="min-h-[160px] font-mono text-xs"
                readOnly
                value={result.primaryResult}
              />
            </div>

            {result.urlParts && (
              <div className="rounded-xl border p-4">
                <div className="text-sm font-medium">
                  {t("url-encoder:urlStructure", "URL 结构")}
                </div>
                <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                  <div>
                    <div className="text-muted-foreground">
                      {t("url-encoder:href", "href")}
                    </div>
                    <div className="break-all">{result.urlParts.href}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      {t("url-encoder:origin", "origin")}
                    </div>
                    <div>{result.urlParts.origin}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      {t("url-encoder:protocol", "protocol")}
                    </div>
                    <div>{result.urlParts.protocol}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      {t("url-encoder:host", "host")}
                    </div>
                    <div>{result.urlParts.host}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      {t("url-encoder:hostname", "hostname")}
                    </div>
                    <div>{result.urlParts.hostname}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      {t("url-encoder:port", "port")}
                    </div>
                    <div>
                      {result.urlParts.port ||
                        t("url-encoder:notProvided", "未提供")}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      {t("url-encoder:pathname", "pathname")}
                    </div>
                    <div className="break-all">{result.urlParts.pathname}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      {t("url-encoder:search", "search")}
                    </div>
                    <div className="break-all">
                      {result.urlParts.search ||
                        t("url-encoder:notProvided", "未提供")}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">
                      {t("url-encoder:hash", "hash")}
                    </div>
                    <div className="break-all">
                      {result.urlParts.hash ||
                        t("url-encoder:notProvided", "未提供")}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {result.queryEntries.length > 0 && (
              <div className="rounded-xl border p-4">
                <div className="text-sm font-medium">
                  {t("url-encoder:queryParameters", "Query 参数")}
                </div>
                <div className="mt-3 space-y-3">
                  {result.queryEntries.map((entry) => (
                    <div
                      className="rounded-lg border bg-muted/20 p-3 text-sm"
                      key={entry.id}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="font-medium">
                          {entry.decodedKey ||
                            t("url-encoder:emptyKey", "(空 key)")}
                        </div>
                        {!entry.hasExplicitValue && (
                          <Badge variant="secondary">
                            {t("url-encoder:noVisibleValue", "无显式 value")}
                          </Badge>
                        )}
                      </div>
                      <div className="mt-2 grid gap-2 text-xs md:grid-cols-2">
                        <div>
                          <div className="text-muted-foreground">
                            {t("url-encoder:originalKey", "原始 key")}
                          </div>
                          <div className="font-mono break-all">
                            {entry.rawKey}
                          </div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">
                            {t("url-encoder:originalValue", "原始 value")}
                          </div>
                          <div className="font-mono break-all">
                            {entry.rawValue ||
                              t("url-encoder:emptyString", "空字符串")}
                          </div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">
                            {t("url-encoder:keyAfterDecoding", "解码后 key")}
                          </div>
                          <div className="font-mono break-all">
                            {entry.decodedKey}
                          </div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">
                            {t("url-encoder:decrypt", "解码后 value")}
                          </div>
                          <div className="font-mono break-all">
                            {entry.decodedValue ||
                              t("url-encoder:emptyString", "空字符串")}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.outputs.map((output) => (
              <div className="space-y-3 rounded-xl border p-4" key={output.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-2">
                    <div className="font-medium">{output.title}</div>
                    <p className="text-sm text-muted-foreground">
                      {output.description}
                    </p>
                  </div>
                  <Button
                    onClick={() => {
                      void copyOutput(output.id);
                    }}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    {t("url-encoder:copy", "复制")}
                  </Button>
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
