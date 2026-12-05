import {
  ArrowDownUp,
  ArrowDownZA,
  ArrowUpAZ,
  Copy,
  Download,
  ListChevronsDownUp,
  ListChevronsUpDown,
  ListMinus,
  Paintbrush,
  PaintbrushVertical,
  SwatchBook,
  Upload,
} from "lucide-react";
import { Button } from "lynote-ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "lynote-ui/tooltip";
import { useT } from "next-i18next/client";
import { useRef, type FC, type ReactNode } from "react";

import type { EditorSide, JsonSortOrder } from "../type";

export type PropsType = {
  side: EditorSide;
  onFormat: () => void;
  onClear: () => void;
  onUpload: (file: File) => Promise<void>;
  onDownload: () => void;
  onCopy: () => Promise<void>;
  onCompress: () => void;
  onEscape: () => void;
  onSort: () => void;
  sortOrder: JsonSortOrder;
  onExpandAll: () => void;
  onCollapseAll: () => void;
};

type ToolbarIconButtonProps = {
  label: string;
  onClick: () => void;
  children: ReactNode;
  className?: string;
};

const ToolbarIconButton: FC<ToolbarIconButtonProps> = ({
  label,
  onClick,
  children,
  className,
}) => (
  <Tooltip>
    <TooltipTrigger
      render={
        <Button
          aria-label={label}
          className={className}
          onClick={onClick}
          size="icon"
          variant="outline"
        >
          {children}
          <span className="sr-only">{label}</span>
        </Button>
      }
    />
    <TooltipContent>
      <p>{label}</p>
    </TooltipContent>
  </Tooltip>
);

const EditorToolbar: FC<PropsType> = ({
  side,
  onFormat,
  onClear,
  onUpload,
  onDownload,
  onCopy,
  onCompress,
  onEscape,
  onSort,
  sortOrder,
  onExpandAll,
  onCollapseAll,
}) => {
  const { t } = useT();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="flex flex-wrap gap-2">
      <ToolbarIconButton
        label={t("json-formatting:formatting", "格式化")}
        onClick={onFormat}
      >
        <PaintbrushVertical />
      </ToolbarIconButton>
      <ToolbarIconButton
        label={t("json-formatting:sort", "排序")}
        onClick={onSort}
        className={sortOrder === "none" ? "" : "bg-muted dark:bg-input/50"}
      >
        {sortOrder === "asc" && <ArrowUpAZ />}
        {sortOrder === "desc" && <ArrowDownZA />}
        {sortOrder === "none" && <ArrowDownUp />}
      </ToolbarIconButton>
      <ToolbarIconButton
        label={t("json-formatting:clear", "清除")}
        onClick={onClear}
      >
        <Paintbrush />
      </ToolbarIconButton>
      <ToolbarIconButton
        label={t("json-formatting:upload", "上传 JSON")}
        onClick={() => {
          fileInputRef.current?.click();
        }}
      >
        <Upload />
      </ToolbarIconButton>
      <ToolbarIconButton
        label={t("json-formatting:downloadFile", "下载文件")}
        onClick={onDownload}
      >
        <Download />
      </ToolbarIconButton>
      <ToolbarIconButton
        label={t("json-formatting:copy", "复制")}
        onClick={() => {
          void onCopy();
        }}
      >
        <Copy />
      </ToolbarIconButton>
      <ToolbarIconButton
        label={t("json-formatting:compression", "压缩")}
        onClick={onCompress}
      >
        <ListMinus />
      </ToolbarIconButton>
      <ToolbarIconButton
        label={t("json-formatting:transfers", "转义")}
        onClick={onEscape}
      >
        <SwatchBook />
      </ToolbarIconButton>
      <ToolbarIconButton
        label={t("json-formatting:expandAll", "全部展开")}
        onClick={onExpandAll}
      >
        <ListChevronsUpDown />
      </ToolbarIconButton>
      <ToolbarIconButton
        label={t("json-formatting:collapseAll", "全部折叠")}
        onClick={onCollapseAll}
      >
        <ListChevronsDownUp />
      </ToolbarIconButton>

      {/**
       * 上传按钮只负责触发选择文件。
       * 真正的导入逻辑统一交给页面状态层。
       */}
      <input
        ref={fileInputRef}
        accept=".json,application/json"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];

          if (!file) {
            return;
          }

          void onUpload(file);
          event.target.value = "";
        }}
        type="file"
      />

      <div className="flex items-center text-xs text-muted-foreground">
        {side === "left"
          ? t("json-formatting:mainInputArea", "主输入区")
          : t("json-formatting:resultEditor", "结果编辑区")}
      </div>
    </div>
  );
};

export default EditorToolbar;
