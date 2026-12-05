"use client";

import { useToolMessages } from "@/lib/use-tool-messages";
import { toast } from "lynote-ui/sonner";
import { useT } from "next-i18next/client";
import { useCallback, useMemo, useState } from "react";
import { createUrlEncoderMessages } from "../utils";

import { useRequestVersion } from "@/lib/use-request-version";

import type {
  UrlToolConfig,
  UrlToolInputMode,
  UrlToolOperation,
  UrlToolResult,
} from "../type";
import {
  DEFAULT_URL_TOOL_CONFIG,
  copyToClipboard,
  getAllowedOperationsByInputMode,
} from "../utils";

/**
 * URL 工具状态与交互逻辑
 */
function useUrlTool() {
  const { t } = useT();
  const { executeUrlTool } = useToolMessages(createUrlEncoderMessages, t);
  const [config, setConfig] = useState<UrlToolConfig>(DEFAULT_URL_TOOL_CONFIG);
  const [result, setResult] = useState<UrlToolResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestVersion = useRequestVersion();

  const clearTransientState = useCallback(() => {
    requestVersion.invalidate();
    setResult(null);
    setError("");
    setLoading(false);
  }, [requestVersion]);

  const updateInput = useCallback(
    (input: string) => {
      setConfig((previousConfig) => ({
        ...previousConfig,
        input,
      }));
      clearTransientState();
    },
    [clearTransientState],
  );

  const updateInputMode = useCallback(
    (inputMode: UrlToolInputMode) => {
      setConfig((previousConfig) => {
        const allowedOperations = getAllowedOperationsByInputMode(inputMode);
        const nextOperation = allowedOperations.includes(
          previousConfig.operation,
        )
          ? previousConfig.operation
          : allowedOperations[0];

        return {
          ...previousConfig,
          inputMode,
          operation: nextOperation,
        };
      });
      clearTransientState();
    },
    [clearTransientState],
  );

  const updateOperation = useCallback(
    (operation: UrlToolOperation) => {
      setConfig((previousConfig) => ({
        ...previousConfig,
        operation,
      }));
      clearTransientState();
    },
    [clearTransientState],
  );

  const updatePlusAsSpace = useCallback(
    (plusAsSpace: boolean) => {
      setConfig((previousConfig) => ({
        ...previousConfig,
        plusAsSpace,
      }));
      clearTransientState();
    },
    [clearTransientState],
  );

  const resetToDefaults = useCallback(() => {
    setConfig(DEFAULT_URL_TOOL_CONFIG);
    clearTransientState();
  }, [clearTransientState]);

  const clearResult = useCallback(() => {
    clearTransientState();
  }, [clearTransientState]);

  const execute = useCallback(async () => {
    const configSnapshot = config;
    const version = requestVersion.start();

    setResult(null);
    setLoading(true);
    setError("");

    try {
      const nextResult = await executeUrlTool(configSnapshot);

      if (!requestVersion.isCurrent(version)) {
        return;
      }

      setResult(nextResult);
      toast.success(
        t(
          "url-encoder:urlCompleteTheResultIsHeldInThis",
          "URL {{value0}}已完成，当前结果仅保留在本页面内存中。",
          {
            value0:
              configSnapshot.operation === "parse"
                ? t("url-encoder:parsing", "解析")
                : configSnapshot.operation === "encode"
                  ? t("url-encoder:encoding", "编码")
                  : t("url-encoder:decoding", "解码"),
          },
        ),
      );
    } catch (executionError) {
      if (!requestVersion.isCurrent(version)) {
        return;
      }

      const nextError =
        executionError instanceof Error
          ? executionError.message
          : t(
              "url-encoder:couldNotProcessTheUrlTryAgain",
              "URL 处理失败，请重试。",
            );

      setError(nextError);
      setResult(null);
      toast.error(nextError);
    } finally {
      if (requestVersion.isCurrent(version)) {
        setLoading(false);
      }
    }
  }, [config, executeUrlTool, requestVersion, t]);

  const copyOutput = useCallback(
    async (outputId: string) => {
      const output = result?.outputs.find((item) => item.id === outputId);

      if (!output) {
        return;
      }

      await copyToClipboard(output.value);
      toast.success(
        t("url-encoder:copiedToTheClipboard", "{{value0}}已复制到剪贴板。", {
          value0: output.title,
        }),
      );
    },
    [result?.outputs, t],
  );

  const value = useMemo(
    () => ({
      config,
      result,
      loading,
      error,
      updateInput,
      updateInputMode,
      updateOperation,
      updatePlusAsSpace,
      resetToDefaults,
      clearResult,
      execute,
      copyOutput,
    }),
    [
      clearResult,
      config,
      copyOutput,
      error,
      execute,
      loading,
      resetToDefaults,
      result,
      updateInput,
      updateInputMode,
      updateOperation,
      updatePlusAsSpace,
    ],
  );

  return value;
}

export type UrlToolContextValue = ReturnType<typeof useUrlTool>;

export default useUrlTool;
