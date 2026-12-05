"use client";

import { useToolMessages } from "@/lib/use-tool-messages";
import { toast } from "lynote-ui/sonner";
import { useT } from "next-i18next/client";
import type { ClipboardEvent } from "react";
import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { createBarcodeToolMessages } from "../utils";

import { useRequestVersion } from "@/lib/use-request-version";

import type { BarcodeParseResult, BarcodeToolConfig } from "../type";
import {
  DEFAULT_BARCODE_TOOL_CONFIG,
  extractImageFileFromClipboard,
} from "../utils";

const subscribeToClientReady = () => () => undefined;
const getClientReadySnapshot = () => true;
const getServerReadySnapshot = () => false;

/**
 * 条形码工具的主状态与交互逻辑。
 */
function useBarcodeTool() {
  const { t } = useT();
  const { generateBarcodeResult, getSymbologyMeta, parseBarcodeFromFile } =
    useToolMessages(createBarcodeToolMessages, t);
  const [config, setConfig] = useState<BarcodeToolConfig>(
    DEFAULT_BARCODE_TOOL_CONFIG,
  );

  const [parseResult, setParseResult] = useState<BarcodeParseResult | null>(
    null,
  );
  const [parseLoading, setParseLoading] = useState(false);
  const [parseError, setParseError] = useState("");
  const parseRequestVersion = useRequestVersion();
  const clientReady = useSyncExternalStore(
    subscribeToClientReady,
    getClientReadySnapshot,
    getServerReadySnapshot,
  );

  // 静态导出会预渲染客户端组件，浏览器画布只能在接管完成后创建。
  const generateState = useMemo(() => {
    if (!clientReady || config.mode !== "generate") {
      return { result: null, error: "" };
    }

    if (!config.text.trim()) {
      return { result: null, error: "" };
    }

    try {
      return { result: generateBarcodeResult(config), error: "" };
    } catch (error) {
      return {
        result: null,
        error:
          error instanceof Error
            ? error.message
            : t(
                "barcode-tool:couldNotGenerateTheBarcodeCheckTheInput",
                "条形码生成失败，请检查输入。",
              ),
      };
    }
  }, [clientReady, config, generateBarcodeResult, t]);

  const invalidateParse = useCallback(() => {
    parseRequestVersion.invalidate();
    setParseLoading(false);
  }, [parseRequestVersion]);

  const updateConfig = useCallback(
    <Key extends keyof BarcodeToolConfig>(
      key: Key,
      value: BarcodeToolConfig[Key],
    ) => {
      setConfig((previousConfig) => ({
        ...previousConfig,
        [key]: value,
      }));
    },
    [],
  );

  const switchMode = useCallback(
    (mode: BarcodeToolConfig["mode"]) => {
      invalidateParse();
      setConfig((previousConfig) => ({
        ...previousConfig,
        mode,
      }));

      if (mode === "generate") {
        setParseError("");
      }
    },
    [invalidateParse],
  );

  // 切换码制时，自动同步示例值，避免上一个码制的内容触发校验失败。
  const switchSymbology = useCallback(
    (symbology: BarcodeToolConfig["symbology"]) => {
      setConfig((previousConfig) => ({
        ...previousConfig,
        symbology,
        text: getSymbologyMeta(symbology).example,
      }));
    },
    [getSymbologyMeta],
  );

  const fillExample = useCallback(() => {
    setConfig((previousConfig) => ({
      ...previousConfig,
      text: getSymbologyMeta(previousConfig.symbology).example,
    }));
    toast.success(
      t(
        "barcode-tool:loadedAnExampleForThisFormat",
        "已填充当前码制的示例内容。",
      ),
    );
  }, [getSymbologyMeta, t]);

  const resetToDefaults = useCallback(() => {
    invalidateParse();
    setConfig(DEFAULT_BARCODE_TOOL_CONFIG);
    setParseResult(null);
    setParseError("");
    toast.success(
      t(
        "barcode-tool:restoredTheDefaultBarcodeSettings",
        "已恢复条形码工具默认配置。",
      ),
    );
  }, [invalidateParse, t]);

  const parseFile = useCallback(
    async (file: File | null) => {
      if (!file) {
        return;
      }

      const version = parseRequestVersion.start();

      setParseLoading(true);
      setParseError("");
      setParseResult(null);

      try {
        const nextResult = await parseBarcodeFromFile(file);

        if (!parseRequestVersion.isCurrent(version)) {
          return;
        }

        setConfig((previousConfig) => ({
          ...previousConfig,
          mode: "parse",
        }));
        setParseResult(nextResult);
        toast.success(t("barcode-tool:barcodeDecoded", "条形码解析成功。"));
      } catch (error) {
        if (!parseRequestVersion.isCurrent(version)) {
          return;
        }

        const message =
          error instanceof Error
            ? error.message
            : t(
                "barcode-tool:couldNotDecodeThisBarcodeTryAgain",
                "条形码解析失败，请稍后重试。",
              );

        setParseResult(null);
        setParseError(message);
        toast.error(message);
      } finally {
        if (parseRequestVersion.isCurrent(version)) {
          setParseLoading(false);
        }
      }
    },
    [parseBarcodeFromFile, parseRequestVersion, t],
  );

  const parseClipboard = useCallback(
    async (event: ClipboardEvent<HTMLElement>) => {
      const file = await extractImageFileFromClipboard(event);

      if (!file) {
        toast.message(
          t(
            "barcode-tool:noClipboardImageFoundCopyABarcodeImage",
            "剪贴板里没有检测到图片，请先复制条形码截图。",
          ),
        );
        return;
      }

      await parseFile(file);
    },
    [parseFile, t],
  );

  const clearParseResult = useCallback(() => {
    invalidateParse();
    setParseResult(null);
    setParseError("");
  }, [invalidateParse]);

  const copyText = useCallback(
    async (value: string, successMessage: string) => {
      if (!navigator.clipboard?.writeText) {
        toast.error(
          t(
            "barcode-tool:selectAndCopyTheTextManuallyInThis",
            "当前浏览器不支持直接复制文本，请手动选择内容复制。",
          ),
        );
        return;
      }

      try {
        await navigator.clipboard.writeText(value);
        toast.success(successMessage);
      } catch {
        toast.error(
          t(
            "barcode-tool:couldNotCopyTextCheckClipboardPermissions",
            "复制文本失败，请确认浏览器是否允许剪贴板写入。",
          ),
        );
      }
    },
    [t],
  );

  const value = useMemo(
    () => ({
      config,
      generateResult: generateState.result,
      generateError: generateState.error,
      parseResult,
      parseLoading,
      parseError,
      updateConfig,
      switchMode,
      switchSymbology,
      fillExample,
      resetToDefaults,
      parseFile,
      parseClipboard,
      clearParseResult,
      copyText,
    }),
    [
      config,
      generateState.result,
      generateState.error,
      parseResult,
      parseLoading,
      parseError,
      updateConfig,
      switchMode,
      switchSymbology,
      fillExample,
      resetToDefaults,
      parseFile,
      parseClipboard,
      clearParseResult,
      copyText,
    ],
  );

  return value;
}

export type BarcodeToolContextValue = ReturnType<typeof useBarcodeTool>;

export default useBarcodeTool;
