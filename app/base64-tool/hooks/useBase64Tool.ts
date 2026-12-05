"use client";

import { useToolMessages } from "@/lib/use-tool-messages";
import { toast } from "lynote-ui/sonner";
import { useT } from "next-i18next/client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createBase64ToolMessages } from "../utils";

import { useRequestVersion } from "@/lib/use-request-version";

import type {
  Base64TextDecoding,
  Base64ToolConfig,
  Base64ToolInputMode,
  Base64ToolOutputMode,
  Base64ToolResult,
} from "../type";
import {
  copyToClipboard,
  createExampleInput,
  DEFAULT_BASE64_TOOL_CONFIG,
  downloadTextFile,
  formatFileSize,
  MAX_FILE_SIZE_BYTES,
  readFileAsBytes,
} from "../utils";

type FileState = {
  file: File | null;
  bytes: Uint8Array | null;
};

/**
 * Base64 工具的主状态与交互逻辑。
 */
function useBase64Tool() {
  const { t } = useT();
  const { generateBase64ToolResult } = useToolMessages(
    createBase64ToolMessages,
    t,
  );
  const [config, setConfig] = useState<Base64ToolConfig>(
    DEFAULT_BASE64_TOOL_CONFIG,
  );
  const [fileState, setFileState] = useState<FileState>({
    file: null,
    bytes: null,
  });
  const [result, setResult] = useState<Base64ToolResult | null>(null);
  const [processingLoading, setProcessingLoading] = useState(false);
  const [fileLoading, setFileLoading] = useState(false);
  const [error, setError] = useState("");
  const previewRequestVersion = useRequestVersion();
  const fileReadRequestVersion = useRequestVersion();
  const loading = processingLoading || fileLoading;

  useEffect(() => {
    const hasInput =
      config.inputMode === "file"
        ? Boolean(fileState.file && fileState.bytes)
        : Boolean(config.input.trim());
    const version = previewRequestVersion.start();

    if (!hasInput) {
      const clearTimer = window.setTimeout(() => {
        if (!previewRequestVersion.isCurrent(version)) {
          return;
        }

        setResult(null);
        setError("");
        setProcessingLoading(false);
      }, 0);

      return () => {
        window.clearTimeout(clearTimer);
      };
    }

    const loadingTimer = window.setTimeout(() => {
      if (previewRequestVersion.isCurrent(version)) {
        setResult(null);
        setProcessingLoading(true);
      }
    }, 0);
    const processTimer = window.setTimeout(() => {
      try {
        const nextResult = generateBase64ToolResult(config, fileState);

        if (!previewRequestVersion.isCurrent(version)) {
          return;
        }

        setResult(nextResult);
        setError("");
      } catch (nextError) {
        if (!previewRequestVersion.isCurrent(version)) {
          return;
        }

        setResult(null);
        setError(
          nextError instanceof Error
            ? nextError.message
            : t(
                "base64-tool:base64ProcessingFailedCheckInput",
                "Base64 处理失败，请检查输入内容。",
              ),
        );
      } finally {
        if (previewRequestVersion.isCurrent(version)) {
          setProcessingLoading(false);
        }
      }
    }, 120);

    return () => {
      window.clearTimeout(loadingTimer);
      window.clearTimeout(processTimer);
    };
  }, [config, fileState, generateBase64ToolResult, previewRequestVersion, t]);

  const cancelFileRead = useCallback(() => {
    fileReadRequestVersion.invalidate();
    setFileLoading(false);
  }, [fileReadRequestVersion]);

  const updateInput = useCallback((input: string) => {
    setConfig((previousConfig) => ({
      ...previousConfig,
      input,
    }));
  }, []);

  const updateInputMode = useCallback(
    (inputMode: Base64ToolInputMode) => {
      cancelFileRead();
      setConfig((previousConfig) => ({
        ...previousConfig,
        inputMode,
        input:
          inputMode === "file"
            ? ""
            : previousConfig.inputMode === "file"
              ? ""
              : previousConfig.input,
        lineByLine:
          inputMode === "file" || inputMode === "data-url"
            ? false
            : previousConfig.lineByLine,
      }));

      if (inputMode !== "file") {
        setFileState({
          file: null,
          bytes: null,
        });
      }
    },
    [cancelFileRead],
  );

  const updateOutputMode = useCallback((outputMode: Base64ToolOutputMode) => {
    setConfig((previousConfig) => ({
      ...previousConfig,
      outputMode,
    }));
  }, []);

  const updateTextDecoding = useCallback((textDecoding: Base64TextDecoding) => {
    setConfig((previousConfig) => ({
      ...previousConfig,
      textDecoding,
    }));
  }, []);

  const updateDataUrlMimeType = useCallback((dataUrlMimeType: string) => {
    setConfig((previousConfig) => ({
      ...previousConfig,
      dataUrlMimeType,
    }));
  }, []);

  const updateIgnoreWhitespace = useCallback((ignoreWhitespace: boolean) => {
    setConfig((previousConfig) => ({
      ...previousConfig,
      ignoreWhitespace,
    }));
  }, []);

  const updateAutoPad = useCallback((autoPad: boolean) => {
    setConfig((previousConfig) => ({
      ...previousConfig,
      autoPad,
    }));
  }, []);

  const updateKeepBase64UrlPadding = useCallback(
    (keepBase64UrlPadding: boolean) => {
      setConfig((previousConfig) => ({
        ...previousConfig,
        keepBase64UrlPadding,
      }));
    },
    [],
  );

  const updateLineByLine = useCallback((lineByLine: boolean) => {
    setConfig((previousConfig) => ({
      ...previousConfig,
      lineByLine,
    }));
  }, []);

  const fillExample = useCallback(() => {
    if (config.inputMode === "file") {
      toast.message(
        t(
          "base64-tool:fileModeSelectsTheLocalFileDirectlyAnd",
          "文件模式请直接选择本地文件，示例不会自动填充。",
        ),
      );
      return;
    }

    setConfig((previousConfig) => ({
      ...previousConfig,
      input: createExampleInput(previousConfig.inputMode),
    }));
    toast.success(
      t(
        "base64-tool:anIllustrativeElementOfThePreModuleHas",
        "已填充当前模式的示例内容。",
      ),
    );
  }, [config.inputMode, t]);

  const clearInput = useCallback(() => {
    cancelFileRead();
    setConfig((previousConfig) => ({
      ...previousConfig,
      input: "",
    }));
    setFileState({
      file: null,
      bytes: null,
    });
  }, [cancelFileRead]);

  const resetToDefaults = useCallback(() => {
    cancelFileRead();
    setConfig(DEFAULT_BASE64_TOOL_CONFIG);
    setFileState({
      file: null,
      bytes: null,
    });
  }, [cancelFileRead]);

  const setSelectedFile = useCallback(
    async (file: File | null) => {
      const version = fileReadRequestVersion.start();

      previewRequestVersion.invalidate();
      setProcessingLoading(false);
      setResult(null);

      if (!file) {
        setFileState({
          file: null,
          bytes: null,
        });
        setFileLoading(false);
        setError("");
        return;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        const nextError = t(
          "base64-tool:chooseOneFileOfAtMost2",
          "文件大小超出限制，当前仅支持不超过 {{value0}} 的单文件。",
          { value0: formatFileSize(MAX_FILE_SIZE_BYTES) },
        );

        setFileState({
          file: null,
          bytes: null,
        });
        setFileLoading(false);
        setError(nextError);
        toast.error(nextError);
        return;
      }

      setFileLoading(true);
      setError("");

      try {
        const bytes = await readFileAsBytes(file);

        if (!fileReadRequestVersion.isCurrent(version)) {
          return;
        }

        setFileState({
          file,
          bytes,
        });
        setError("");
        toast.success(
          t(
            "base64-tool:theFileHasBeenImportedAndTheResults",
            "文件已导入，结果将在当前页面内存中即时更新。",
          ),
        );
      } catch (nextError) {
        if (!fileReadRequestVersion.isCurrent(version)) {
          return;
        }

        const message =
          nextError instanceof Error
            ? nextError.message
            : t("base64-tool:fileReadingFailed", "文件读取失败。");

        setFileState({
          file: null,
          bytes: null,
        });
        setError(message);
        setResult(null);
        toast.error(message);
      } finally {
        if (fileReadRequestVersion.isCurrent(version)) {
          setFileLoading(false);
        }
      }
    },
    [fileReadRequestVersion, previewRequestVersion, t],
  );

  const clearSelectedFile = useCallback(() => {
    cancelFileRead();
    setFileState({
      file: null,
      bytes: null,
    });
  }, [cancelFileRead]);

  const copyOutput = useCallback(
    async (outputId: string) => {
      const output = result?.outputs.find((item) => item.id === outputId);

      if (!output) {
        return;
      }

      await copyToClipboard(output.value);
      toast.success(
        t("base64-tool:copiedToTheClipboard", "{{value0}}已复制到剪贴板。", {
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
        t("base64-tool:downloaded", "{{value0}}已下载到本地文件。", {
          value0: output.title,
        }),
      );
    },
    [result?.outputs, t],
  );

  const value = useMemo(
    () => ({
      config,
      fileState,
      result,
      loading,
      error,
      updateInput,
      updateInputMode,
      updateOutputMode,
      updateTextDecoding,
      updateDataUrlMimeType,
      updateIgnoreWhitespace,
      updateAutoPad,
      updateKeepBase64UrlPadding,
      updateLineByLine,
      fillExample,
      clearInput,
      resetToDefaults,
      setSelectedFile,
      clearSelectedFile,
      copyOutput,
      downloadOutput,
    }),
    [
      clearInput,
      clearSelectedFile,
      config,
      copyOutput,
      downloadOutput,
      error,
      fileState,
      fillExample,
      loading,
      resetToDefaults,
      result,
      setSelectedFile,
      updateAutoPad,
      updateDataUrlMimeType,
      updateIgnoreWhitespace,
      updateInput,
      updateInputMode,
      updateKeepBase64UrlPadding,
      updateLineByLine,
      updateOutputMode,
      updateTextDecoding,
    ],
  );

  return value;
}

export type Base64ToolContextValue = ReturnType<typeof useBase64Tool>;

export default useBase64Tool;
