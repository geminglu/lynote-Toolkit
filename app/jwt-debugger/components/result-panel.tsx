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
import { createJwtDebuggerMessages } from "../utils";

import {
  ToolEmptyState,
  ToolErrorState,
  ToolLoadingState,
} from "@/components/ToolState";

import { useT } from "next-i18next/client";
import { useJwtDebuggerContext } from "../hooks/useJwtDebuggerContext";
import type { JwtTimeClaimInfo } from "../type";
import { getTimeClaimStatusTone } from "../utils";

function formatGeneratedAt(timestamp: number, t: TFunction = sourceT) {
  return new Intl.DateTimeFormat(t("common:languageCode", "zh-CN"), {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(timestamp);
}

function getVerificationAlertVariant(status: string) {
  return status === "error" ? "destructive" : "default";
}

function getTimeClaimTextColor(claimInfo: JwtTimeClaimInfo) {
  switch (getTimeClaimStatusTone(claimInfo.status)) {
    case "success":
      return "text-emerald-600";
    case "warning":
      return "text-amber-700";
    default:
      return "text-muted-foreground";
  }
}

/**
 * JWT 结果面板
 */
const ResultPanel: FC = () => {
  const { t } = useT();
  const { formatClaimValue, getTimeClaimStatusLabel } = useToolMessages(
    createJwtDebuggerMessages,
    t,
  );
  const { result, error, loading, copyOutput } = useJwtDebuggerContext();

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{t("jwt-debugger:scanResult", "解析结果")}</CardTitle>
        <CardDescription>
          {t(
            "jwt-debugger:displaysTheResultsOfHeaderPayloadTimeClass",
            "展示 Header、Payload、时间类 claim 和签名验证结果，支持分项复制。",
          )}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <ToolErrorState
            message={error}
            title={t("jwt-debugger:parsingFailed", "解析失败")}
          />
        )}

        {!result && !loading && !error && (
          <ToolEmptyState
            description={t(
              "jwt-debugger:leftPasteTokenAndThenClickParsingJwt",
              "左侧粘贴 token 后点击“解析 JWT”或“解析并验签”，结果仅保留在当前页面会话中。",
            )}
            title={t("jwt-debugger:noScanResultYet", "还没有解析结果")}
          />
        )}

        {loading && (
          <ToolLoadingState
            message={t(
              "jwt-debugger:parsingJwtAndPerformingTheWebCryptoApi",
              "正在解析 JWT，并根据当前配置调用浏览器的 Web Crypto API 执行验签，请稍候。",
            )}
          />
        )}

        {result && (
          <>
            <Alert>
              <AlertTitle>
                {t(
                  "jwt-debugger:currentResultWillNotBeSavedAutomatically",
                  "当前结果不会自动保存",
                )}
              </AlertTitle>
              <AlertDescription>
                {t(
                  "jwt-debugger:processedAt",
                  "{{summary}}。执行时间 {{generatedAt}}。",
                  {
                    summary: result.summary,
                    generatedAt: formatGeneratedAt(result.generatedAt, t),
                  },
                )}
              </AlertDescription>
            </Alert>

            <Alert
              variant={getVerificationAlertVariant(result.verification.status)}
            >
              <AlertTitle>{result.verification.title}</AlertTitle>
              <AlertDescription>{result.verification.message}</AlertDescription>
            </Alert>

            {result.warnings.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-sm">
                <div className="font-medium text-amber-700">
                  {t("jwt-debugger:debugHints", "调试提示")}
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
                {t("jwt-debugger:structureOverview", "结构概览")}
              </div>
              <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                <div>
                  <div className="text-muted-foreground">
                    {t("jwt-debugger:identificationAlgorithm", "识别算法")}
                  </div>
                  <div className="flex items-center gap-2">
                    <span>
                      {result.algorithm ||
                        t("jwt-debugger:notProvided", "未提供")}
                    </span>
                    {result.algorithm && (
                      <Badge
                        variant={
                          result.supportedAlgorithm ? "outline" : "secondary"
                        }
                      >
                        {result.supportedAlgorithm
                          ? t("jwt-debugger:firstEditionSupport", "首版支持")
                          : t("jwt-debugger:notYetSupported", "暂未支持")}
                      </Badge>
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("jwt-debugger:tokenLength", "Token 长度")}
                  </div>
                  <div>
                    {t("jwt-debugger:characters", "{{tokenLength}} 个字符", {
                      tokenLength: result.tokenLength,
                    })}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("jwt-debugger:headerFields2", "Header 字段数")}
                  </div>
                  <div>{Object.keys(result.header).length}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("jwt-debugger:payloadFields2", "Payload 字段数")}
                  </div>
                  <div>{Object.keys(result.payload).length}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("jwt-debugger:signatureLength", "Signature 长度")}
                  </div>
                  <div>
                    {t("jwt-debugger:characters2", "{{length}} 个字符", {
                      length: result.signature.length,
                    })}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("jwt-debugger:tokenType", "Token 类型")}
                  </div>
                  <div>
                    {typeof result.header.typ === "string"
                      ? result.header.typ
                      : t("jwt-debugger:notProvided", "未提供")}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border p-4">
              <div className="text-sm font-medium">
                {t("jwt-debugger:keyFields", "关键字段")}
              </div>
              <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                <div>
                  <div className="text-muted-foreground">
                    {t("jwt-debugger:kid", "kid")}
                  </div>
                  <div>{formatClaimValue(result.header.kid)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("jwt-debugger:iss", "iss")}
                  </div>
                  <div>{formatClaimValue(result.payload.iss)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("jwt-debugger:sub", "sub")}
                  </div>
                  <div>{formatClaimValue(result.payload.sub)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("jwt-debugger:aud", "aud")}
                  </div>
                  <div className="break-all">
                    {formatClaimValue(result.payload.aud)}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    {t("jwt-debugger:jti", "jti")}
                  </div>
                  <div>{formatClaimValue(result.payload.jti)}</div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border p-4">
              <div className="text-sm font-medium">
                {t("jwt-debugger:timeClass", "时间类 Claim")}
              </div>
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                {result.claimInfos.map((claimInfo) => (
                  <div
                    className="rounded-lg border bg-muted/20 p-3 text-sm"
                    key={claimInfo.claim}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-medium">{claimInfo.label}</div>
                      <Badge variant="outline">
                        {getTimeClaimStatusLabel(claimInfo.status)}
                      </Badge>
                    </div>
                    <div className="mt-2 text-xs text-muted-foreground">
                      {t("jwt-debugger:rawValue", "原值：{{rawValue}}", {
                        rawValue: formatClaimValue(claimInfo.rawValue),
                      })}
                    </div>
                    {claimInfo.isoTime && (
                      <div className="mt-1 text-xs text-muted-foreground">
                        {t("jwt-debugger:localTime", "本地时间：{{isoTime}}", {
                          isoTime: claimInfo.isoTime,
                        })}
                      </div>
                    )}
                    <p
                      className={`mt-2 text-xs ${getTimeClaimTextColor(claimInfo)}`}
                    >
                      {claimInfo.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {result.outputs.map((output) => (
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
                      variant="outline"
                    >
                      {t("jwt-debugger:copy", "复制")}
                    </Button>
                  </div>
                </div>

                <Textarea
                  className="min-h-[160px] font-mono text-xs"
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
