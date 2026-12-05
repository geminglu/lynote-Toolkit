"use client";

import { sourceT } from "@/lib/source-translation";
import { useToolMessages } from "@/lib/use-tool-messages";
import type { TFunction } from "i18next";
import { Eye, EyeOff } from "lucide-react";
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
import { Switch } from "lynote-ui/switch";
import { Textarea } from "lynote-ui/textarea";
import type { FC } from "react";
import { createKeyGeneratorMessages } from "../utils";

import {
  ToolEmptyState,
  ToolErrorState,
  ToolLoadingState,
} from "@/components/ToolState";

import { useT } from "next-i18next/client";
import { useKeyGeneratorContext } from "../hooks/useKeyGeneratorContext";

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
 * 密钥生成结果面板
 */
const ResultPanel: FC = () => {
  const { t } = useT();
  const { createMaskedValue } = useToolMessages(createKeyGeneratorMessages, t);
  const {
    result,
    error,
    loading,
    showSensitiveData,
    toggleSensitiveData,
    copyOutput,
    downloadOutput,
  } = useKeyGeneratorContext();

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{t("key-generator:generateResults", "生成结果")}</CardTitle>
        <CardDescription>
          {t(
            "key-generator:hidesSensitiveContentByDefaultPleaseOpenThe",
            "默认隐藏敏感内容；需要查看时请手动开启显示。",
          )}
        </CardDescription>

        <CardAction>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {t("key-generator:showSensitiveContent", "显示敏感内容")}
            </span>
            <Switch
              checked={showSensitiveData}
              onCheckedChange={toggleSensitiveData}
            />
          </div>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <ToolErrorState
            message={error}
            title={t("key-generator:generatingFailed", "生成失败")}
          />
        )}

        {!result && !loading && !error && (
          <ToolEmptyState
            description={t(
              "key-generator:clickGeneratesAfterTheLeftConfirmationConfigurationAnd",
              "左侧确认配置后点击“生成”，结果只会保留在当前页面会话中。",
            )}
            title={t("key-generator:noResultsYet", "还没有生成结果")}
          />
        )}

        {loading && (
          <ToolLoadingState
            message={t(
              "key-generator:callingTheWebCryptoApiBrowserToGenerate",
              "正在调用浏览器的 Web Crypto API 生成密钥，请稍候。",
            )}
          />
        )}

        {result && (
          <>
            <Alert>
              <AlertTitle>
                {t(
                  "key-generator:currentResultWillNotBeSavedAutomatically",
                  "当前结果不会自动保存",
                )}
              </AlertTitle>
              <AlertDescription>
                {t(
                  "key-generator:generatedAt",
                  "{{summary}}。生成时间 {{generatedAt}}。",
                  {
                    summary: result.summary,
                    generatedAt: formatGeneratedAt(result.generatedAt, t),
                  },
                )}
              </AlertDescription>
            </Alert>

            {result.outputs.map((output) => {
              const visibleValue =
                output.sensitive && !showSensitiveData
                  ? createMaskedValue(output.value)
                  : output.value;

              return (
                <div
                  className="space-y-3 rounded-xl border p-4"
                  key={output.id}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="font-medium">{output.title}</div>
                        <Badge
                          variant={output.sensitive ? "secondary" : "outline"}
                        >
                          {output.sensitive
                            ? t("key-generator:sensitiveContent", "敏感内容")
                            : t("key-generator:publicContent", "可公开内容")}
                        </Badge>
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
                        {t("key-generator:copy", "复制")}
                      </Button>
                      <Button
                        onClick={() => {
                          downloadOutput(output.id);
                        }}
                        size="sm"
                        variant="outline"
                      >
                        {t("key-generator:download", "下载")}
                      </Button>
                    </div>
                  </div>

                  <Textarea
                    className="min-h-[220px] font-mono text-xs"
                    readOnly
                    value={visibleValue}
                  />

                  {output.sensitive && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      {showSensitiveData ? (
                        <Eye className="size-3.5" />
                      ) : (
                        <EyeOff className="size-3.5" />
                      )}
                      <span>
                        {showSensitiveData
                          ? t(
                              "key-generator:sensitivityIsCurrentlyShownAndAttentionIsPaid",
                              "当前已显示敏感内容，请注意周围环境与录屏。",
                            )
                          : t(
                              "key-generator:theOriginalResultIsStillUsedForCopying",
                              "当前为隐藏状态，复制和下载仍会使用原始结果。",
                            )}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default ResultPanel;
