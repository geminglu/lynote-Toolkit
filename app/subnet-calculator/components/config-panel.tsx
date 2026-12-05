import { Button } from "lynote-ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "lynote-ui/card";
import { Input } from "lynote-ui/input";
import { Label } from "lynote-ui/label";
import { NativeSelect, NativeSelectOption } from "lynote-ui/native-select";
import { Textarea } from "lynote-ui/textarea";
import type { FC, ReactNode } from "react";

import { useSubnetCalculatorContext } from "../context";
import type { CheckMode, MaskMode, SplitMode, SummaryMode } from "../type";
import { MAX_BATCH_LINES } from "../utils";

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}

const Field: FC<FieldProps> = ({ id, label, hint, children }) => (
  <div className="space-y-2">
    <Label htmlFor={id}>{label}</Label>
    {children}
    {hint && (
      <p id={`${id}-hint`} className="text-sm text-muted-foreground">
        {hint}
      </p>
    )}
  </div>
);

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  hint?: string;
  numeric?: boolean;
  multiline?: boolean;
}

const TextField: FC<TextFieldProps> = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  hint,
  numeric,
  multiline,
}) => {
  const shared = {
    id,
    value,
    placeholder,
    "aria-describedby": hint ? `${id}-hint` : undefined,
    autoComplete: "off",
    autoCapitalize: "none",
    spellCheck: false,
  };
  return (
    <Field id={id} label={label} hint={hint}>
      {multiline ? (
        <Textarea
          {...shared}
          className="min-h-36 resize-y font-mono"
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <Input
          {...shared}
          className="font-mono"
          inputMode={numeric ? "numeric" : undefined}
          maxLength={256}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
};

interface ConfigCardProps {
  title: string;
  description: string;
  onExample: () => void;
  children: ReactNode;
}

const ConfigCard: FC<ConfigCardProps> = ({
  title,
  description,
  onExample,
  children,
}) => (
  <Card className="min-w-0">
    <CardHeader>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>{title}</CardTitle>
        <Button type="button" size="sm" variant="outline" onClick={onExample}>
          填入示例
        </Button>
      </div>
      <CardDescription>{description}</CardDescription>
    </CardHeader>
    <CardContent className="space-y-4">{children}</CardContent>
  </Card>
);

function CalculationConfig() {
  const { calculation, setCalculation } = useSubnetCalculatorContext();
  const { mode, value, prefix, family } = calculation;
  const update = (patch: Partial<typeof calculation>) =>
    setCalculation((current) => ({ ...current, ...patch }));
  const prefixOnly = /^\/?\s*\d+$/.test(value.trim());
  const inlinePrefix = !prefixOnly && /[/\s]/.test(value.trim());

  function fillExample() {
    if (mode === "auto") {
      update({ value: "192.168.1.130/26", prefix: "", family: 4 });
    } else {
      update({
        value: mode === "mask" ? "255.255.255.192" : "0.0.0.63",
        prefix: "192.168.1.130",
      });
    }
  }

  return (
    <ConfigCard
      title="地址与掩码"
      description="输入变化后实时计算。"
      onExample={fillExample}
    >
      <Field id="calculation-mode" label="输入格式">
        <NativeSelect
          id="calculation-mode"
          value={mode}
          onChange={(event) =>
            update({ mode: event.target.value as MaskMode, prefix: "" })
          }
        >
          <NativeSelectOption value="auto">自动识别</NativeSelectOption>
          <NativeSelectOption value="mask">IPv4 子网掩码</NativeSelectOption>
          <NativeSelectOption value="wildcard">
            IPv4 通配符掩码
          </NativeSelectOption>
        </NativeSelect>
      </Field>
      <TextField
        id="calculation-value"
        label={mode === "auto" ? "IP、CIDR 或掩码" : "点分掩码"}
        value={value}
        onChange={(value) => update({ value })}
        placeholder={
          mode === "wildcard"
            ? "0.0.0.63"
            : mode === "mask"
              ? "255.255.255.192"
              : "192.168.1.130/26"
        }
        hint={
          mode === "auto"
            ? "支持 IPv4 / IPv6、IP 加掩码，以及单独的 /26 或 255.255.255.192。"
            : undefined
        }
      />
      {mode === "auto" && prefixOnly && (
        <Field id="calculation-family" label="IP 协议">
          <NativeSelect
            id="calculation-family"
            value={family}
            onChange={(event) =>
              update({ family: event.target.value === "6" ? 6 : 4, prefix: "" })
            }
          >
            <NativeSelectOption value="4">IPv4</NativeSelectOption>
            <NativeSelectOption value="6">IPv6</NativeSelectOption>
          </NativeSelect>
        </Field>
      )}
      {(mode !== "auto" || (!inlinePrefix && !prefixOnly)) && (
        <TextField
          id="calculation-prefix"
          label={
            mode === "auto" ? "前缀或掩码（可分开填写）" : "IPv4 地址（可选）"
          }
          value={prefix}
          onChange={(prefix) => update({ prefix })}
          placeholder={
            mode === "auto" ? "/26 或 255.255.255.192" : "192.168.1.130"
          }
        />
      )}
    </ConfigCard>
  );
}

function SplitConfig() {
  const { split } = useSubnetCalculatorContext();
  const { mode, parent, prefix, count, demands } = split.input;
  const update = (patch: Partial<typeof split.input>) =>
    split.setInput((current) => ({ ...current, ...patch }));

  return (
    <ConfigCard
      title="划分参数"
      description="等分支持 IPv4 和 IPv6，按主机需求规划支持 IPv4。"
      onExample={() =>
        update({
          parent: "192.168.1.0/24",
          prefix: "/26",
          count: "3",
          demands: "办公 100\n测试 50\n设备 20",
        })
      }
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (mode === "vlsm") split.run();
        }}
      >
        <TextField
          id="split-parent"
          label="母网段"
          value={parent}
          onChange={(parent) => update({ parent })}
          placeholder="192.168.1.0/24"
        />
        <Field id="split-mode" label="划分方式">
          <NativeSelect
            id="split-mode"
            value={mode}
            onChange={(event) =>
              update({ mode: event.target.value as SplitMode })
            }
          >
            <NativeSelectOption value="prefix">
              按目标前缀等分
            </NativeSelectOption>
            <NativeSelectOption value="count">
              按子网数量等分
            </NativeSelectOption>
            <NativeSelectOption value="vlsm">
              按主机需求规划（VLSM）
            </NativeSelectOption>
          </NativeSelect>
        </Field>
        {mode === "prefix" && (
          <TextField
            id="split-prefix"
            label="目标前缀"
            value={prefix}
            onChange={(prefix) => update({ prefix })}
            placeholder="/26"
            numeric
          />
        )}
        {mode === "count" && (
          <TextField
            id="split-count"
            label="所需子网数"
            value={count}
            onChange={(count) => update({ count })}
            placeholder="3"
            numeric
          />
        )}
        {mode === "vlsm" && (
          <TextField
            id="split-demands"
            label="主机需求"
            value={demands}
            onChange={(demands) => update({ demands })}
            placeholder={"办公 100\n测试 50\n设备 20"}
            hint={`每行填写名称和主机数。点对点链路填写“上联 /31”。最多 ${MAX_BATCH_LINES} 行。`}
            multiline
          />
        )}
        {mode === "vlsm" && <Button type="submit">计算划分</Button>}
      </form>
    </ConfigCard>
  );
}

function CheckConfig() {
  const { check, setCheck } = useSubnetCalculatorContext();
  const { mode, parent, addresses, other } = check;
  const update = (patch: Partial<typeof check>) =>
    setCheck((current) => ({ ...current, ...patch }));

  return (
    <ConfigCard
      title="待检查地址"
      description="使用同一协议的地址或网段。"
      onExample={() =>
        update({
          parent: "192.168.1.128/26",
          addresses: "192.168.1.130\n192.168.1.250",
          other: "192.168.1.128/27",
        })
      }
    >
      <Field id="check-mode" label="检查方式">
        <NativeSelect
          id="check-mode"
          value={mode}
          onChange={(event) =>
            update({ mode: event.target.value as CheckMode })
          }
        >
          <NativeSelectOption value="membership">
            检查 IP 归属
          </NativeSelectOption>
          <NativeSelectOption value="overlap">比较网段重叠</NativeSelectOption>
        </NativeSelect>
      </Field>
      <TextField
        id="check-parent"
        label={mode === "membership" ? "目标网段" : "网段 A"}
        value={parent}
        onChange={(parent) => update({ parent })}
        placeholder="192.168.1.128/26"
      />
      {mode === "membership" ? (
        <TextField
          id="check-addresses"
          label="待检查 IP"
          value={addresses}
          onChange={(addresses) => update({ addresses })}
          placeholder={"192.168.1.130\n192.168.1.250"}
          hint={`每行一个 IP，最多 ${MAX_BATCH_LINES} 行。`}
          multiline
        />
      ) : (
        <TextField
          id="check-other"
          label="网段 B"
          value={other}
          onChange={(other) => update({ other })}
          placeholder="192.168.1.128/27"
        />
      )}
    </ConfigCard>
  );
}

function SummaryConfig() {
  const { summary } = useSubnetCalculatorContext();
  const { mode, start, end, list } = summary.input;
  const update = (patch: Partial<typeof summary.input>) =>
    summary.setInput((current) => ({ ...current, ...patch }));

  return (
    <ConfigCard
      title="待汇总地址"
      description="生成精确覆盖输入地址的 CIDR 清单。"
      onExample={() =>
        update({
          start: "192.168.1.10",
          end: "192.168.1.20",
          list: "192.168.1.0/25\n192.168.1.128/25\n192.168.3.0/24",
        })
      }
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (mode === "merge") summary.run();
        }}
      >
        <Field id="summary-mode" label="汇总方式">
          <NativeSelect
            id="summary-mode"
            value={mode}
            onChange={(event) =>
              update({ mode: event.target.value as SummaryMode })
            }
          >
            <NativeSelectOption value="range">
              起止 IP 转 CIDR
            </NativeSelectOption>
            <NativeSelectOption value="merge">
              合并 IP 和 CIDR
            </NativeSelectOption>
          </NativeSelect>
        </Field>
        {mode === "range" ? (
          <>
            <TextField
              id="summary-start"
              label="起始 IP"
              value={start}
              onChange={(start) => update({ start })}
              placeholder="192.168.1.10"
            />
            <TextField
              id="summary-end"
              label="结束 IP"
              value={end}
              onChange={(end) => update({ end })}
              placeholder="192.168.1.20"
            />
          </>
        ) : (
          <TextField
            id="summary-list"
            label="IP 或 CIDR 清单"
            value={list}
            onChange={(list) => update({ list })}
            placeholder={"192.168.1.0/25\n192.168.1.128/25"}
            hint={`每行一个 IP 或 CIDR，最多 ${MAX_BATCH_LINES} 行。`}
            multiline
          />
        )}
        {mode === "merge" && <Button type="submit">生成 CIDR 清单</Button>}
      </form>
    </ConfigCard>
  );
}

export default function ConfigPanel() {
  const { tab } = useSubnetCalculatorContext();
  switch (tab) {
    case "calculate":
      return <CalculationConfig />;
    case "split":
      return <SplitConfig />;
    case "check":
      return <CheckConfig />;
    case "summary":
      return <SummaryConfig />;
  }
}
