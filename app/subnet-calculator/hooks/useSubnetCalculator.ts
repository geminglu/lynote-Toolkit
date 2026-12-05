import { useToolMessages } from "@/lib/use-tool-messages";
import { createSubnetCalculatorMessages } from "../utils";

import { toast } from "lynote-ui/sonner";
import { useT } from "next-i18next/client";
import { useEffect, useMemo, useRef, useState } from "react";

import type {
  CalculationInput,
  CheckInput,
  SplitInput,
  SummaryInput,
} from "../type";
import { errorMessage } from "../utils";

export const TOOL_TABS = [
  { value: "calculate", label: "子网计算" },
  { value: "split", label: "子网划分" },
  { value: "check", label: "归属与重叠" },
  { value: "summary", label: "范围与汇总" },
] as const;

type ToolTab = (typeof TOOL_TABS)[number]["value"];

const INITIAL_CALCULATION: CalculationInput = {
  mode: "auto",
  value: "",
  prefix: "",
  family: 4,
};
const INITIAL_SPLIT: SplitInput = {
  mode: "prefix",
  parent: "",
  prefix: "",
  count: "",
  demands: "",
};
const INITIAL_CHECK: CheckInput = {
  mode: "membership",
  parent: "",
  addresses: "",
  other: "",
};
const INITIAL_SUMMARY: SummaryInput = {
  mode: "range",
  start: "",
  end: "",
  list: "",
};

function attempt<T>(compute: () => T) {
  try {
    return { data: compute(), error: null };
  } catch (error) {
    return { data: null, error: errorMessage(error) };
  }
}

/** 只比较实际参与计算的字段，切换模式时保留仍然有效的提交。 */
function useSubmittedCalculation<Input, Result>(
  initial: Input,
  compute: (input: Input) => Result,
  getExecution: (input: Input) => "manual" | "ready" | "empty",
  matchesInput: (current: Input, previous: Input) => boolean,
) {
  const [input, setInput] = useState(initial);
  const [submitted, setSubmitted] = useState<{
    input: Input;
    output: ReturnType<typeof attempt<Result>>;
  } | null>(null);

  const execution = getExecution(input);
  const live = useMemo(
    () => (execution === "ready" ? attempt(() => compute(input)) : null),
    [compute, execution, input],
  );
  const manual = execution === "manual";
  const matchingSubmission =
    submitted && matchesInput(input, submitted.input) ? submitted : null;

  function run() {
    setSubmitted({ input, output: attempt(() => compute(input)) });
  }

  return {
    input,
    setInput,
    run,
    data: (manual ? submitted?.output.data : live?.data) ?? null,
    error: (manual ? matchingSubmission?.output.error : live?.error) ?? null,
    stale: manual && Boolean(submitted?.output.data) && !matchingSubmission,
  };
}

export function useSubnetCalculator() {
  const { t } = useT();
  const { calculateSubnet, inspectSubnets, splitSubnet, summarizeSubnets } =
    useToolMessages(createSubnetCalculatorMessages, t);
  const [tab, setTab] = useState<ToolTab>("calculate");
  const focusField = useRef<string | null>(null);

  useEffect(() => {
    if (focusField.current) {
      document.getElementById(focusField.current)?.focus();
      focusField.current = null;
    }
  }, [tab]);
  const [calculation, setCalculation] = useState(INITIAL_CALCULATION);
  const [check, setCheck] = useState(INITIAL_CHECK);
  const split = useSubmittedCalculation(
    INITIAL_SPLIT,
    splitSubnet,
    (input) => {
      if (input.mode === "vlsm") return "manual";
      const target = input.mode === "count" ? input.count : input.prefix;
      return input.parent.trim() && target.trim() ? "ready" : "empty";
    },
    (input, submitted) =>
      input.parent === submitted.parent && input.demands === submitted.demands,
  );
  const summary = useSubmittedCalculation(
    INITIAL_SUMMARY,
    summarizeSubnets,
    (input) => {
      if (input.mode === "merge") return "manual";
      return input.start.trim() && input.end.trim() ? "ready" : "empty";
    },
    (input, submitted) => input.list === submitted.list,
  );

  const calculated = useMemo(() => {
    if (!calculation.value.trim()) return null;
    return attempt(() => calculateSubnet(calculation));
  }, [calculateSubnet, calculation]);
  const checked = useMemo(() => {
    const target = check.mode === "membership" ? check.addresses : check.other;
    if (!check.parent.trim() || !target.trim()) return null;
    return attempt(() => inspectSubnets(check));
  }, [check, inspectSubnets]);

  function sendToSplit(cidr: string) {
    split.setInput((input) =>
      input.parent === cidr ? input : { ...input, parent: cidr },
    );
    focusField.current = "split-parent";
    setTab("split");
  }

  function sendToCheck(cidr: string) {
    setCheck((input) => ({ ...input, mode: "membership", parent: cidr }));
    focusField.current = "check-parent";
    setTab("check");
  }

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t("subnet-calculator:copyedToClipboard", "已复制到剪贴板"));
    } catch {
      toast.error(
        t(
          "subnet-calculator:couldNotCloseTemporaryFolderS2",
          "复制失败，请检查剪贴板权限或手动复制。",
        ),
      );
    }
  }

  return {
    tab,
    setTab,
    calculation,
    setCalculation,
    calculated,
    split,
    check,
    setCheck,
    checked,
    summary,
    sendToSplit,
    sendToCheck,
    copy,
  };
}
