"use client";

import MarkdownRenderer from "@/components/MarkdownRenderer";
import { Alert, AlertDescription, AlertTitle } from "lynote-ui/alert";
import { useT } from "next-i18next/client";
import WorkspaceLayout from "../../components/WorkspaceLayout";
import EditorPanel from "./components/editor-panel";
import HistorySidebar from "./components/history-sidebar";
import { JsonFormattingProvider } from "./context";
import { useJsonFormattingContext } from "./hooks/useJsonFormattingContext";

type JsonFormattingWorkspaceClientProps = {
  markdownContent: string;
};

function JsonFormattingWorkspaceContent({
  markdownContent,
}: JsonFormattingWorkspaceClientProps) {
  const { t } = useT();
  const { leftError } = useJsonFormattingContext();

  return (
    <WorkspaceLayout
      contentClassName=""
      footer={<MarkdownRenderer content={markdownContent} />}
      header={{
        title: t("json-formatting:jsonFormatter", "JSON 格式化"),
        description: t(
          "json-formatting:theLeftIsTheMainInputSourceAnd",
          "左侧作为主输入源，右侧会在左侧 JSON 合法时自动同步格式化结果。",
        ),
      }}
      sidebar={<HistorySidebar />}
      widthMode="fluid"
    >
      <div className="flex min-h-0 flex-col gap-4 lg:h-[calc(100vh-100px)] lg:min-h-[50vh]">
        {leftError && (
          <Alert variant="destructive">
            <AlertTitle>
              {t("json-formatting:leftJsonParsingFailed", "左侧 JSON 解析失败")}
            </AlertTitle>
            <AlertDescription>{leftError}</AlertDescription>
          </Alert>
        )}

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
          <EditorPanel
            description={t(
              "json-formatting:thisIsTheOriginalJsonInputAreaThe",
              "这里是原始 JSON 输入区。左侧变化会驱动右侧重新生成格式化结果。",
            )}
            side="left"
            title={t("json-formatting:rawData", "原始数据")}
          />
          <EditorPanel
            description={t(
              "json-formatting:thisIsTheFormattingResultAreaYouCan",
              "这里是格式化结果区。你可以继续手动编辑，但不会反向同步到左侧。",
            )}
            side="right"
            title={t("json-formatting:formatResults", "格式化结果")}
          />
        </div>
      </div>
    </WorkspaceLayout>
  );
}

export default function JsonFormattingWorkspaceClient({
  markdownContent,
}: JsonFormattingWorkspaceClientProps) {
  return (
    <JsonFormattingProvider>
      <JsonFormattingWorkspaceContent markdownContent={markdownContent} />
    </JsonFormattingProvider>
  );
}
