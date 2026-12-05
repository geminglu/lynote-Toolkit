import { useToolMessages } from "@/lib/use-tool-messages";
import { createSubnetCalculatorMessages } from "../utils";

import { ArrowRight, Copy } from "lucide-react";
import { Button } from "lynote-ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "lynote-ui/card";
import { useT } from "next-i18next/client";
import type { FC, ReactNode } from "react";

import { useSubnetCalculatorContext } from "../context";
import type { AddressFamily } from "../type";
import {
  addressBits,
  availableAddresses,
  calculateSubnet,
  formatAddress,
  formatCidr,
  formatRange,
  inspectSubnets,
  ipv4HostRange,
  splitSubnet,
  subnetSize,
  summarizeSubnets,
} from "../utils";
import { ResultTable } from "./result-table";

interface CopyProps {
  value: string;
  label: string;
  disabled?: boolean;
  iconOnly?: boolean;
}

const CopyButton: FC<CopyProps> = ({ value, label, disabled, iconOnly }) => {
  const { copy } = useSubnetCalculatorContext();
  return (
    <Button
      type="button"
      size={iconOnly ? "icon-sm" : "sm"}
      variant={iconOnly ? "ghost" : "outline"}
      aria-label={label}
      title={iconOnly ? label : undefined}
      disabled={disabled}
      onClick={() => void copy(value)}
    >
      <Copy aria-hidden="true" />
      {!iconOnly && label}
    </Button>
  );
};

type ResultRow = readonly [label: string, value: string];

interface DetailProps {
  rows: ResultRow[];
}

const Details: FC<DetailProps> = ({ rows }) => {
  const { t } = useT();
  return (
    <dl className="grid min-w-0 gap-x-4 gap-y-1 sm:grid-cols-[max-content_minmax(0,1fr)]">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-b py-1 last:border-b-0 sm:col-span-2 sm:grid-cols-subgrid"
        >
          <dt className="col-span-2 pt-1 text-sm text-muted-foreground sm:col-span-1 sm:pt-0">
            {label}
          </dt>
          <dd className="col-span-2 flex min-w-0 items-center justify-between gap-2 sm:col-span-1">
            <code className="min-w-0 text-sm wrap-anywhere [font-variant-numeric:tabular-nums]">
              {value}
            </code>
            <CopyButton
              label={t("subnet-calculator:copy2", "复制{{value0}}", {
                value0: label,
              })}
              value={value}
              iconOnly
            />
          </dd>
        </div>
      ))}
    </dl>
  );
};

interface BinaryProps {
  family: AddressFamily;
  prefix: number;
  rows: readonly (readonly [label: string, value: bigint])[];
}

const BinaryDetails: FC<BinaryProps> = ({ family, prefix, rows }) => {
  const { t } = useT();
  const width = family === 4 ? 8 : 16;
  return (
    <details className="rounded-md border p-3">
      <summary className="cursor-pointer font-medium">
        {t("subnet-calculator:binaryPredator", "二进制推导")}
      </summary>
      <div className="mt-3 space-y-3">
        <p className="flex flex-wrap gap-2 text-sm">
          <span className="rounded bg-primary/10 px-2 py-1 font-semibold text-foreground">
            {t("subnet-calculator:networkPosition", "网络位")}
            {prefix}
          </span>
          <span className="rounded border px-2 py-1 text-muted-foreground">
            {family === 4
              ? t("subnet-calculator:hostPosition", "主机位")
              : t("subnet-calculator:postfix", "后缀位")}{" "}
            {addressBits(family) - prefix}
          </span>
        </p>
        {rows.map(([label, value]) => {
          const bits = value.toString(2).padStart(addressBits(family), "0");
          const groups = bits.match(family === 4 ? /.{8}/g : /.{16}/g) ?? [];
          return (
            <div key={label} className="space-y-1">
              <p className="text-sm text-muted-foreground">{label}</p>
              <code className="flex flex-wrap gap-1 text-xs">
                {groups.map((group, index) => {
                  const boundary = Math.max(0, prefix - index * width);
                  return (
                    <span className="rounded-sm border" key={index}>
                      <span className="bg-primary/10 font-semibold">
                        {group.slice(0, boundary)}
                      </span>
                      <span className="text-muted-foreground">
                        {group.slice(boundary)}
                      </span>
                    </span>
                  );
                })}
              </code>
            </div>
          );
        })}
      </div>
    </details>
  );
};

type Calculated = ReturnType<typeof calculateSubnet>;
type SplitResult = ReturnType<typeof splitSubnet>;
type Checked = ReturnType<typeof inspectSubnets>;

const CalculationResult: FC<{ result: Calculated }> = ({ result }) => {
  const { t } = useT();
  const { sendToSplit, sendToCheck } = useSubnetCalculatorContext();
  const { family, prefix, size, mask, wildcard, subnet, address } = result;
  const cidr = subnet ? formatCidr(subnet) : null;
  const rows: ResultRow[] = cidr
    ? [[t("subnet-calculator:networkCidr", "网络 CIDR"), cidr]]
    : [[t("subnet-calculator:prefixLength", "前缀长度"), `/${prefix}`]];
  if (subnet) {
    if (family === 4) {
      const hosts = ipv4HostRange(subnet);
      rows.push([
        t("subnet-calculator:availableAddressRange", "可用地址范围"),
        formatRange({ ...subnet, ...hosts }),
      ]);
    } else {
      rows.push([
        t("subnet-calculator:addressRange", "地址范围"),
        formatRange(subnet),
      ]);
    }
  }
  if (family === 4) {
    rows.push(
      [
        t("subnet-calculator:hostAddressAvailable", "可用主机地址数"),
        availableAddresses(family, prefix).toString(),
      ],
      [
        t("subnet-calculator:totalNumberOfAddresses", "地址总数"),
        size.toString(),
      ],
      [
        t("subnet-calculator:subnetMask", "子网掩码"),
        formatAddress(family, mask),
      ],
      [
        t("subnet-calculator:vaccinationMask", "通配符掩码"),
        formatAddress(family, wildcard),
      ],
    );
    if (subnet) {
      rows.push([
        t("subnet-calculator:chile", "网络地址"),
        formatAddress(family, subnet.start),
      ]);
      if (prefix < 31)
        rows.push([
          t("subnet-calculator:broadcastingAddress", "广播地址"),
          formatAddress(family, subnet.end),
        ]);
    }
  } else {
    rows.push([
      t("subnet-calculator:totalNumberOfAddresses", "地址总数"),
      size.toString(),
    ]);
    if (subnet && address) {
      rows.push(
        [
          t("subnet-calculator:firstAddress", "首地址"),
          formatAddress(family, subnet.start),
        ],
        [
          t("subnet-calculator:lastAddress", "末地址"),
          formatAddress(family, subnet.end),
        ],
        [
          t("subnet-calculator:enterAddressCompression", "输入地址（压缩）"),
          formatAddress(family, address.value),
        ],
        [
          t("subnet-calculator:enterAddressComplete", "输入地址（完整）"),
          formatAddress(family, address.value, true),
        ],
      );
    }
  }
  const binary: BinaryProps["rows"] = [
    ...(address
      ? [
          [
            t("subnet-calculator:enterAddress", "输入地址"),
            address.value,
          ] as const,
        ]
      : []),
    [
      family === 4
        ? t("subnet-calculator:subnetMask", "子网掩码")
        : t("subnet-calculator:prefixMask", "前缀掩码"),
      mask,
    ],
    ...(subnet
      ? [[t("subnet-calculator:chile", "网络地址"), subnet.start] as const]
      : []),
  ];

  return (
    <>
      <Details rows={rows} />
      {family === 4 && prefix >= 31 && (
        <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          {prefix === 31
            ? t(
                "subnet-calculator:ipv431ForPointToPointLinksBoth",
                "IPv4 /31 用于点对点链路，两个地址均可作为端点。",
              )
            : t(
                "subnet-calculator:ipv432IndicatesASingleAddress",
                "IPv4 /32 表示单个地址。",
              )}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <CopyButton
          label={t("subnet-calculator:copyAllResults", "复制全部结果")}
          value={rows.map(([label, value]) => `${label}\t${value}`).join("\n")}
        />
        {cidr && (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => sendToSplit(cidr)}
            >
              {t("subnet-calculator:splitThisSegment", "划分此网段")}
              <ArrowRight aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => sendToCheck(cidr)}
            >
              {t("subnet-calculator:checkIpAffiliation", "检查 IP 归属")}
              <ArrowRight aria-hidden="true" />
            </Button>
          </>
        )}
      </div>
      <BinaryDetails family={family} prefix={prefix} rows={binary} />
    </>
  );
};

interface SplitProps {
  result: SplitResult;
  stale: boolean;
}

const SplitResultView: FC<SplitProps> = ({ result, stale }) => {
  const { t } = useT();
  const { equalSubnetAt } = useToolMessages(createSubnetCalculatorMessages, t);
  if (result.kind === "equal") {
    const { parent, count, prefix, size, requested } = result;
    return (
      <>
        <p className="text-sm wrap-anywhere text-muted-foreground">
          {formatCidr(parent)}
          {t("subnet-calculator:distributableTo", "可划分为")}{" "}
          <strong className="text-foreground">{count.toString()}</strong>
          {t("subnet-calculator:individual", "个 /")}
          {prefix}
          {t("subnet-calculator:subnetsEverySubnet", "子网，每个子网")}
          {size.toString()}
          {t("subnet-calculator:address", "个地址。")}
          {requested !== null &&
            requested !== count &&
            t(
              "subnet-calculator:requestedAddressesRoundedUpToAPowerOf",
              "需求为 {{value0}} 个，按二次幂向上取整。",
              { value0: requested.toString() },
            )}
        </p>
        <ResultTable
          key={`${formatCidr(parent)}/${prefix}`}
          title={t(
            "subnet-calculator:waitingForTheMolecularNetwork",
            "等分子网",
          )}
          columns={[
            t("subnet-calculator:subnetCidr", "子网 CIDR"),
            t("subnet-calculator:addressRange", "地址范围"),
          ]}
          count={count}
          disabled={stale}
          copyPage
          stackSecondColumn
          getRow={(index) => {
            const subnet = equalSubnetAt(result, index);
            const cidr = formatCidr(subnet);
            return { cells: [cidr, formatRange(subnet)], copy: cidr };
          }}
        />
      </>
    );
  }

  const { parent, allocations, remaining, remainingCount } = result;
  const cidrs = allocations.map(({ subnet }) => formatCidr(subnet));
  return (
    <>
      <p className="text-sm wrap-anywhere text-muted-foreground">
        {formatCidr(parent)}
        {t("subnet-calculator:itSDone", "已为")}
        {allocations.length}
        {t(
          "subnet-calculator:subnetsForDistributionOfNeedsSurplus",
          "组需求分配子网，剩余",
        )}{" "}
        {remainingCount.toString()}
        {t("subnet-calculator:address", "个地址。")}
      </p>
      <CopyButton
        label={t("subnet-calculator:copyDistribution", "复制分配结果")}
        disabled={stale}
        value={allocations
          .map(({ name }, index) => `${name}\t${cidrs[index]}`)
          .join("\n")}
      />
      <ResultTable
        title={t("subnet-calculator:distributedSubnet", "已分配子网")}
        columns={[
          t("subnet-calculator:subnetCidr", "子网 CIDR"),
          t("subnet-calculator:name", "名称"),
          t("subnet-calculator:needs", "需求"),
          t("subnet-calculator:availableCapacity", "可用容量"),
        ]}
        count={BigInt(allocations.length)}
        disabled={stale}
        getRow={(index) => {
          const at = Number(index);
          const { name, hosts, pointToPoint, subnet } = allocations[at];
          return {
            cells: [
              cidrs[at],
              name,
              pointToPoint
                ? t("subnet-calculator:pointToPoint", "点对点")
                : hosts.toString(),
              availableAddresses(4, subnet.prefix).toString(),
            ],
            copy: cidrs[at],
          };
        }}
      />
      {remaining.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-medium">
            {t("subnet-calculator:remainingLinks", "剩余网段")}
          </h3>
          <ul className="flex flex-wrap gap-2">
            {remaining.map((subnet) => (
              <li
                key={formatCidr(subnet)}
                className="min-w-0 rounded bg-muted px-2 py-1 font-mono wrap-anywhere"
              >
                {formatCidr(subnet)}
              </li>
            ))}
          </ul>
          <CopyButton
            label={t("subnet-calculator:copyTheRemainingCidr", "复制剩余 CIDR")}
            disabled={stale}
            value={remaining.map(formatCidr).join("\n")}
          />
        </div>
      )}
    </>
  );
};

const CheckResult: FC<{ result: Checked }> = ({ result }) => {
  const { t } = useT();
  const cidr = formatCidr(result.parent);
  if (result.kind === "overlap") {
    const rows: ResultRow[] = [
      [t("subnet-calculator:networkA", "网段 A"), cidr],
      [
        t("subnet-calculator:networkAScope", "网段 A 范围"),
        formatRange(result.parent),
      ],
      [t("subnet-calculator:networkB", "网段 B"), formatCidr(result.other)],
      [
        t("subnet-calculator:networkBScope", "网段 B 范围"),
        formatRange(result.other),
      ],
    ];
    return (
      <>
        <p className="rounded-md bg-muted px-3 py-2 font-medium">
          {result.relation}
        </p>
        <Details rows={rows} />
        <CopyButton
          label={t("subnet-calculator:copyComparisonResults", "复制比较结果")}
          value={[result.relation, ...rows.map((row) => row.join("\t"))].join(
            "\n",
          )}
        />
      </>
    );
  }

  const { addresses } = result;
  const matches = addresses.filter((row) => row.matches).length;
  const rows = addresses.map(({ line, address, matches }) => [
    formatAddress(address.family, address.value),
    String(line),
    matches
      ? t("subnet-calculator:of", "属于")
      : t("subnet-calculator:not", "不属于"),
  ]);
  return (
    <>
      <p className="text-sm wrap-anywhere text-muted-foreground">
        {matches} / {addresses.length}
        {t("subnet-calculator:individualIpBelongingTo", "个 IP 属于")}
        {cidr}。
      </p>
      <CopyButton
        label={t("subnet-calculator:copyAttributionResult", "复制归属结果")}
        value={[
          t("subnet-calculator:targetNetwork", "目标网段\t{{value0}}", {
            value0: cidr,
          }),
          ...rows.map((row) => row.join("\t")),
        ].join("\n")}
      />
      <ResultTable
        title={t("subnet-calculator:adequate", "归属明细")}
        columns={[
          t("subnet-calculator:ipAddress", "IP 地址"),
          t("subnet-calculator:lineNumbers", "行号"),
          t("subnet-calculator:affiliation", "归属"),
        ]}
        count={BigInt(rows.length)}
        getRow={(index) => ({ cells: rows[Number(index)] })}
      />
    </>
  );
};

interface SummaryProps {
  result: ReturnType<typeof summarizeSubnets>;
  stale: boolean;
}

const SummaryResult: FC<SummaryProps> = ({ result, stale }) => {
  const { t } = useT();
  const cidrs = result.map(formatCidr);
  const count = result.reduce(
    (sum, subnet) => sum + subnetSize(subnet.family, subnet.prefix),
    BigInt(0),
  );
  return (
    <>
      <p className="text-sm wrap-anywhere text-muted-foreground">
        {t("subnet-calculator:generate", "生成")}
        {cidrs.length}
        {t("subnet-calculator:cidrOverwrite", "条 CIDR，覆盖")}
        {count.toString()}
        {t("subnet-calculator:address", "个地址。")}
      </p>
      <CopyButton
        label={t("subnet-calculator:copyCidrList", "复制 CIDR 清单")}
        value={cidrs.join("\n")}
        disabled={stale}
      />
      <ResultTable
        title={t("subnet-calculator:cidrList", "CIDR 清单")}
        columns={[
          t("subnet-calculator:networkCidr2", "网段 CIDR"),
          t("subnet-calculator:totalNumberOfAddresses", "地址总数"),
        ]}
        count={BigInt(cidrs.length)}
        disabled={stale}
        getRow={(index) => {
          const at = Number(index);
          const { family, prefix } = result[at];
          return {
            cells: [cidrs[at], subnetSize(family, prefix).toString()],
            copy: cidrs[at],
          };
        }}
      />
    </>
  );
};

interface ResultProps {
  empty: string;
  error?: string | null;
  stale?: boolean;
  children: ReactNode;
}

const ResultCard: FC<ResultProps> = ({ empty, error, stale, children }) => {
  const { t } = useT();
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>
          {t("subnet-calculator:calculateResults", "计算结果")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <p
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm wrap-anywhere text-destructive"
          >
            {error}
          </p>
        )}
        {stale && (
          <p role="status" className="rounded-md bg-muted px-3 py-2 text-sm">
            {t(
              "subnet-calculator:enterTheModifiedTextBelowRecalculationIsAvailable",
              "输入已修改，以下为上一次结果。重新计算后可复制。",
            )}
          </p>
        )}
        {children ||
          (!error && (
            <p className="rounded-md border border-dashed p-5 text-sm text-muted-foreground">
              {empty}
            </p>
          ))}
      </CardContent>
    </Card>
  );
};

export default function ResultPanel() {
  const { t } = useT();
  const { tab, calculated, split, checked, summary } =
    useSubnetCalculatorContext();
  switch (tab) {
    case "calculate":
      return (
        <ResultCard
          empty={t(
            "subnet-calculator:enterTheIpAndPrefixOrFillIn",
            "输入 IP 和前缀，或填入示例查看结果。",
          )}
          error={calculated?.error}
        >
          {calculated?.data && <CalculationResult result={calculated.data} />}
        </ResultCard>
      );
    case "split":
      return (
        <ResultCard
          empty={
            split.input.mode === "vlsm"
              ? t(
                  "subnet-calculator:afterCompletingTheParentSegmentAndHostRequirements",
                  "填写母网段与主机需求后，点击「计算划分」。",
                )
              : t(
                  "subnet-calculator:viewTheResultsAfterCompletingTheParentSegment",
                  "填写母网段和划分条件后查看结果。",
                )
          }
          error={split.error}
          stale={split.stale}
        >
          {split.data && (
            <SplitResultView result={split.data} stale={split.stale} />
          )}
        </ResultCard>
      );
    case "check":
      return (
        <ResultCard
          empty={t(
            "subnet-calculator:fillOutTheSectionAndCheckTheAddress",
            "填写网段和待检查地址后查看结果。",
          )}
          error={checked?.error}
        >
          {checked?.data && <CheckResult result={checked.data} />}
        </ResultCard>
      );
    case "summary":
      return (
        <ResultCard
          empty={
            summary.input.mode === "merge"
              ? t(
                  "subnet-calculator:clickGenerateTheCidrListAfterFillingIn",
                  "填写待汇总地址后，点击「生成 CIDR 清单」。",
                )
              : t(
                  "subnet-calculator:viewTheCidrListAfterCompletingTheIp",
                  "填写起止 IP 后查看 CIDR 清单。",
                )
          }
          error={summary.error}
          stale={summary.stale}
        >
          {summary.data && (
            <SummaryResult result={summary.data} stale={summary.stale} />
          )}
        </ResultCard>
      );
  }
}
