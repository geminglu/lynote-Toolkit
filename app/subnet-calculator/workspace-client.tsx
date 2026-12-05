"use client";

import { Network } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "lynote-ui/tabs";
import type { FC } from "react";

import MarkdownRenderer from "@/components/MarkdownRenderer";
import WorkspaceLayout from "@/components/WorkspaceLayout";

import { useT } from "next-i18next/client";
import ConfigPanel from "./components/config-panel";
import ResultPanel from "./components/result-panel";
import {
  SubnetCalculatorProvider,
  useSubnetCalculatorContext,
} from "./context";
import { TOOL_TABS } from "./hooks/useSubnetCalculator";

interface PropsType {
  markdownContent: string;
}

const WorkspaceContent: FC<PropsType> = ({ markdownContent }) => {
  const { t } = useT();
  const { tab, setTab } = useSubnetCalculatorContext();

  const labels = {
    calculate: t("subnet-calculator:tabCalculate", "子网计算"),
    split: t("subnet-calculator:tabSplit", "子网划分"),
    check: t("subnet-calculator:tabCheck", "归属与重叠"),
    summary: t("subnet-calculator:tabSummary", "范围与汇总"),
  };
  return (
    <WorkspaceLayout
      header={{
        title: t("subnet-calculator:subnetCalculator", "掩码计算器"),
        description: t(
          "subnet-calculator:calculateIpv4AndIpv6SubnetsPlanAllocations",
          "计算 IPv4 / IPv6 子网、规划网段、检查地址归属和汇总 CIDR。",
        ),
        icon: <Network className="size-5" />,
      }}
      footer={<MarkdownRenderer content={markdownContent} />}
    >
      <Tabs
        className="min-w-0 gap-4"
        value={tab}
        onValueChange={(value) => setTab(value)}
      >
        <TabsList
          aria-label={t(
            "subnet-calculator:subnetCalculatorFeatures",
            "掩码计算器功能",
          )}
          className="max-w-full min-w-0 justify-start overflow-x-auto group-data-horizontal/tabs:h-11"
        >
          {TOOL_TABS.map((value) => (
            <TabsTrigger
              className="shrink-0 px-2.5 data-active:border-border sm:px-4"
              key={value}
              value={value}
            >
              {labels[value]}
            </TabsTrigger>
          ))}
        </TabsList>
        {TOOL_TABS.map((value) => (
          <TabsContent className="min-w-0" key={value} value={value}>
            {tab === value && (
              <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
                <ConfigPanel />
                <ResultPanel />
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </WorkspaceLayout>
  );
};

const SubnetCalculatorWorkspaceClient: FC<PropsType> = (props) => (
  <SubnetCalculatorProvider>
    <WorkspaceContent {...props} />
  </SubnetCalculatorProvider>
);

export default SubnetCalculatorWorkspaceClient;
