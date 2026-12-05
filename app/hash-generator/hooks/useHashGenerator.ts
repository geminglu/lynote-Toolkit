"use client";

import { useToolMessages } from "@/lib/use-tool-messages";
import { toast } from "lynote-ui/sonner";
import { useT } from "next-i18next/client";
import { useCallback, useMemo, useState } from "react";
import { createHashGeneratorMessages } from "../utils";

import { useRequestVersion } from "@/lib/use-request-version";

import type {
  GeneratorAlgorithm,
  HashAlgorithm,
  HashEncoding,
  HashGenerationResult,
  HashGeneratorConfig,
  HashInputType,
  HashMode,
  HmacAlgorithm,
} from "../type";
import {
  DEFAULT_HASH_GENERATOR_CONFIG,
  MAX_FILE_SIZE_BYTES,
  downloadTextFile,
  formatFileSize,
  getDefaultAlgorithmsByMode,
} from "../utils";

function createConfigByInputType(
  inputType: HashInputType,
  previousConfig: HashGeneratorConfig,
): HashGeneratorConfig {
  const sharedFields = {
    mode: previousConfig.mode,
    algorithms: previousConfig.algorithms,
    encoding: previousConfig.encoding,
    expectedHash: previousConfig.expectedHash,
    secret: previousConfig.secret,
  };

  return inputType === "text"
    ? {
        inputType,
        text: "",
        ...sharedFields,
      }
    : {
        inputType,
        file: null,
        ...sharedFields,
      };
}

function toggleAlgorithmInList(
  algorithms: GeneratorAlgorithm[],
  algorithm: GeneratorAlgorithm,
) {
  if (algorithms.includes(algorithm)) {
    return algorithms.filter((item) => item !== algorithm);
  }

  return [...algorithms, algorithm];
}

function createConfigByMode(
  mode: HashMode,
  previousConfig: HashGeneratorConfig,
): HashGeneratorConfig {
  return {
    ...previousConfig,
    mode,
    algorithms: getDefaultAlgorithmsByMode(mode),
    expectedHash: "",
  };
}

function useHashGenerator() {
  const { t } = useT();
  const { generateHashResult } = useToolMessages(
    createHashGeneratorMessages,
    t,
  );
  const [config, setConfig] = useState<HashGeneratorConfig>(
    DEFAULT_HASH_GENERATOR_CONFIG,
  );
  const [result, setResult] = useState<HashGenerationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestVersion = useRequestVersion();

  const clearTransientState = useCallback(() => {
    requestVersion.invalidate();
    setResult(null);
    setError("");
    setLoading(false);
  }, [requestVersion]);

  const updateInputType = useCallback(
    (inputType: HashInputType) => {
      setConfig((previousConfig) =>
        createConfigByInputType(inputType, previousConfig),
      );
      clearTransientState();
    },
    [clearTransientState],
  );

  const updateMode = useCallback(
    (mode: HashMode) => {
      setConfig((previousConfig) => createConfigByMode(mode, previousConfig));
      clearTransientState();
    },
    [clearTransientState],
  );

  const updateEncoding = useCallback(
    (encoding: HashEncoding) => {
      setConfig((previousConfig) => ({
        ...previousConfig,
        encoding,
      }));
      clearTransientState();
    },
    [clearTransientState],
  );

  const toggleAlgorithm = useCallback(
    (algorithm: HashAlgorithm | HmacAlgorithm) => {
      setConfig((previousConfig) => ({
        ...previousConfig,
        algorithms: toggleAlgorithmInList(previousConfig.algorithms, algorithm),
      }));
      clearTransientState();
    },
    [clearTransientState],
  );

  const updateText = useCallback(
    (text: string) => {
      setConfig((previousConfig) =>
        previousConfig.inputType === "text"
          ? {
              ...previousConfig,
              text,
            }
          : previousConfig,
      );
      clearTransientState();
    },
    [clearTransientState],
  );

  const updateExpectedHash = useCallback(
    (expectedHash: string) => {
      setConfig((previousConfig) => ({
        ...previousConfig,
        expectedHash,
      }));
      clearTransientState();
    },
    [clearTransientState],
  );

  const updateSecret = useCallback(
    (secret: string) => {
      setConfig((previousConfig) => ({
        ...previousConfig,
        secret,
      }));
      clearTransientState();
    },
    [clearTransientState],
  );

  const setSelectedFile = useCallback(
    (file: File | null) => {
      clearTransientState();

      if (file && file.size > MAX_FILE_SIZE_BYTES) {
        const nextError = t(
          "hash-generator:chooseOneFileOfAtMost",
          "文件大小超出限制，当前仅支持不超过 {{value0}} 的单文件。",
          { value0: formatFileSize(MAX_FILE_SIZE_BYTES) },
        );

        setError(nextError);
        toast.error(nextError);
        return;
      }

      setConfig((previousConfig) =>
        previousConfig.inputType === "file"
          ? {
              ...previousConfig,
              file,
            }
          : previousConfig,
      );
    },
    [clearTransientState, t],
  );

  const clearSelectedFile = useCallback(() => {
    setConfig((previousConfig) =>
      previousConfig.inputType === "file"
        ? {
            ...previousConfig,
            file: null,
          }
        : previousConfig,
    );
    clearTransientState();
  }, [clearTransientState]);

  const resetToDefaults = useCallback(() => {
    setConfig(DEFAULT_HASH_GENERATOR_CONFIG);
    clearTransientState();
  }, [clearTransientState]);

  const clearResult = useCallback(() => {
    clearTransientState();
  }, [clearTransientState]);

  const generate = useCallback(async () => {
    const configSnapshot = config;
    const version = requestVersion.start();

    setResult(null);
    setLoading(true);
    setError("");

    try {
      const nextResult = await generateHashResult(configSnapshot);

      if (!requestVersion.isCurrent(version)) {
        return;
      }

      setResult(nextResult);
      toast.success(
        t(
          "hash-generator:generatedTheResultIsHeldInThisPage",
          "{{value0}} 结果已生成，当前结果仅保留在本页面内存中。",
          {
            value0:
              configSnapshot.mode === "hmac"
                ? "HMAC"
                : t("hash-generator:hashi", "哈希"),
          },
        ),
      );
    } catch (generationError) {
      if (!requestVersion.isCurrent(version)) {
        return;
      }

      const nextError =
        generationError instanceof Error
          ? generationError.message
          : t(
              "hash-generator:couldNotGenerateTryAgain",
              "{{value0}} 生成失败，请重试。",
              {
                value0:
                  configSnapshot.mode === "hmac"
                    ? "HMAC"
                    : t("hash-generator:hashi", "哈希"),
              },
            );

      setError(nextError);
      setResult(null);
      toast.error(nextError);
    } finally {
      if (requestVersion.isCurrent(version)) {
        setLoading(false);
      }
    }
  }, [config, generateHashResult, requestVersion, t]);

  const copyOutput = useCallback(
    async (outputId: string) => {
      const output = result?.outputs.find((item) => item.id === outputId);

      if (!output) {
        return;
      }

      await navigator.clipboard.writeText(output.value);
      toast.success(
        t("hash-generator:copiedTheResult", "{{value0}} 结果已复制到剪贴板。", {
          value0: output.title,
        }),
      );
    },
    [result?.outputs, t],
  );

  const downloadOutput = useCallback(
    (outputId: string) => {
      const output = result?.outputs.find((item) => item.id === outputId);

      if (!output) {
        return;
      }

      downloadTextFile(output.filename, output.value, output.mimeType);
      toast.success(
        t(
          "hash-generator:downloadedTheResult",
          "{{value0}} 结果已下载到本地文件。",
          { value0: output.title },
        ),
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
      updateMode,
      updateInputType,
      updateEncoding,
      toggleAlgorithm,
      updateText,
      updateExpectedHash,
      updateSecret,
      setSelectedFile,
      clearSelectedFile,
      resetToDefaults,
      clearResult,
      generate,
      copyOutput,
      downloadOutput,
    }),
    [
      clearResult,
      clearSelectedFile,
      config,
      copyOutput,
      downloadOutput,
      error,
      generate,
      loading,
      resetToDefaults,
      result,
      setSelectedFile,
      toggleAlgorithm,
      updateEncoding,
      updateExpectedHash,
      updateMode,
      updateInputType,
      updateSecret,
      updateText,
    ],
  );

  return value;
}

export default useHashGenerator;

export type HashGeneratorContextValue = ReturnType<typeof useHashGenerator>;
