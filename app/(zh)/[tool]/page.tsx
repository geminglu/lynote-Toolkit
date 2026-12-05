import ToolPage from "@/components/ToolPage";
import { localizedTool } from "@/lib/localized-catalog";
import { createToolMetadata, TOOL_ROUTE_CONFIGS } from "@/lib/seo";
export const dynamicParams = false;
export function generateStaticParams() {
  return TOOL_ROUTE_CONFIGS.map((config) => ({ tool: config.route.slice(1) }));
}
type Props = { params: Promise<{ tool: string }> };
export async function generateMetadata({ params }: Props) {
  return createToolMetadata(
    await localizedTool((await params).tool, "zh-CN"),
    "zh-CN",
  );
}
export default async function Page({ params }: Props) {
  return <ToolPage slug={(await params).tool} locale="zh-CN" />;
}
