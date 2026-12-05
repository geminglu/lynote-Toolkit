"use client";

import { useToolMessages } from "@/lib/use-tool-messages";
import { toast } from "lynote-ui/sonner";
import { useT } from "next-i18next/client";
import { useCallback, useMemo, useState } from "react";
import { createJwtDebuggerMessages } from "../utils";

import { useRequestVersion } from "@/lib/use-request-version";

import type {
  JwtDebuggerConfig,
  JwtDebuggerResult,
  JwtVerificationKeyType,
} from "../type";
import { DEFAULT_JWT_DEBUGGER_CONFIG, copyToClipboard } from "../utils";

/**
 * JWT 调试工具状态与交互逻辑
 */
function useJwtDebugger() {
  const { t } = useT();
  const { executeJwtDebugger } = useToolMessages(createJwtDebuggerMessages, t);
  const [config, setConfig] = useState<JwtDebuggerConfig>(
    DEFAULT_JWT_DEBUGGER_CONFIG,
  );
  const [result, setResult] = useState<JwtDebuggerResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestVersion = useRequestVersion();

  const clearTransientState = useCallback(() => {
    requestVersion.invalidate();
    setResult(null);
    setError("");
    setLoading(false);
  }, [requestVersion]);

  const updateToken = useCallback(
    (token: string) => {
      setConfig((previousConfig) => ({
        ...previousConfig,
        token,
      }));
      clearTransientState();
    },
    [clearTransientState],
  );

  const updateVerificationEnabled = useCallback(
    (verificationEnabled: boolean) => {
      setConfig((previousConfig) => ({
        ...previousConfig,
        verificationEnabled,
      }));
      clearTransientState();
    },
    [clearTransientState],
  );

  const updateVerificationKeyType = useCallback(
    (verificationKeyType: JwtVerificationKeyType) => {
      setConfig((previousConfig) => ({
        ...previousConfig,
        verificationKeyType,
      }));
      clearTransientState();
    },
    [clearTransientState],
  );

  const updateVerificationKey = useCallback(
    (verificationKey: string) => {
      setConfig((previousConfig) => ({
        ...previousConfig,
        verificationKey,
      }));
      clearTransientState();
    },
    [clearTransientState],
  );

  const updateClockToleranceSeconds = useCallback(
    (clockToleranceSeconds: number) => {
      setConfig((previousConfig) => ({
        ...previousConfig,
        clockToleranceSeconds: Number.isFinite(clockToleranceSeconds)
          ? Math.max(0, clockToleranceSeconds)
          : 0,
      }));
      clearTransientState();
    },
    [clearTransientState],
  );

  const resetToDefaults = useCallback(() => {
    setConfig(DEFAULT_JWT_DEBUGGER_CONFIG);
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
      const nextResult = await executeJwtDebugger(configSnapshot);

      if (!requestVersion.isCurrent(version)) {
        return;
      }

      setResult(nextResult);
      toast.success(
        t(
          "jwt-debugger:completeTheResultIsHeldInThisPage",
          "{{value0}}已完成，当前结果仅保留在本页面内存中。",
          {
            value0: configSnapshot.verificationEnabled
              ? t("jwt-debugger:jwtParsingAndChecking", "JWT 解析与验签")
              : t("jwt-debugger:decodeJwt", "JWT 解析"),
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
              "jwt-debugger:jwtParsingFailedPleaseTryAgain",
              "JWT 解析失败，请重试。",
            );

      setError(nextError);
      setResult(null);
      toast.error(nextError);
    } finally {
      if (requestVersion.isCurrent(version)) {
        setLoading(false);
      }
    }
  }, [config, executeJwtDebugger, requestVersion, t]);

  const copyOutput = useCallback(
    async (outputId: string) => {
      const output = result?.outputs.find((item) => item.id === outputId);

      if (!output) {
        return;
      }

      await copyToClipboard(output.value);
      toast.success(
        t("jwt-debugger:copiedToTheClipboard", "{{value0}}已复制到剪贴板。", {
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
      updateToken,
      updateVerificationEnabled,
      updateVerificationKeyType,
      updateVerificationKey,
      updateClockToleranceSeconds,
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
      updateClockToleranceSeconds,
      updateToken,
      updateVerificationEnabled,
      updateVerificationKey,
      updateVerificationKeyType,
    ],
  );

  return value;
}

export type JwtDebuggerContextValue = ReturnType<typeof useJwtDebugger>;

export default useJwtDebugger;
