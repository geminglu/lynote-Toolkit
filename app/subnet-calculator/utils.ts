import { sourceT } from "@/lib/source-translation";
import type { TFunction } from "i18next";
import type {
  Address,
  AddressFamily,
  CalculationInput,
  CheckInput,
  SplitInput,
  Subnet,
  SummaryInput,
} from "./type";

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);
export const MAX_BATCH_LINES = 1000;
const MAX_BATCH_LENGTH = 128_000;

export function addressBits(family: AddressFamily) {
  return family === 4 ? 32 : 128;
}

export function subnetSize(family: AddressFamily, prefix: number) {
  return ONE << BigInt(addressBits(family) - prefix);
}

export function formatAddress(
  family: AddressFamily,
  value: bigint,
  expanded = false,
): string {
  if (family === 4) {
    return [24, 16, 8, 0]
      .map((offset) => ((value >> BigInt(offset)) & BigInt(255)).toString())
      .join(".");
  }

  const parts = value.toString(16).padStart(32, "0").match(/.{4}/g) ?? [];
  if (expanded) return parts.join(":");
  if (value >> BigInt(32) === BigInt(65535)) {
    return `::ffff:${formatAddress(4, value & BigInt(4294967295))}`;
  }
  const groups = parts.map((part) => Number.parseInt(part, 16).toString(16));
  let bestStart = 0;
  let bestLength = 1;
  let runStart = 0;
  for (const [index, group] of groups.entries()) {
    if (group !== "0") {
      runStart = index + 1;
      continue;
    }
    const length = index - runStart + 1;
    if (length > bestLength) {
      bestStart = runStart;
      bestLength = length;
    }
  }
  return bestLength > 1
    ? `${groups.slice(0, bestStart).join(":")}::${groups.slice(bestStart + bestLength).join(":")}`
    : groups.join(":");
}

export function makeSubnet(address: Address, prefix: number): Subnet {
  const size = subnetSize(address.family, prefix);
  const start = address.value & -size;
  return { family: address.family, prefix, start, end: start + size - ONE };
}

export function formatCidr(subnet: Subnet) {
  return `${formatAddress(subnet.family, subnet.start)}/${subnet.prefix}`;
}

export function formatRange({ family, start, end }: Subnet) {
  return `${formatAddress(family, start)} – ${formatAddress(family, end)}`;
}

export function ipv4HostRange(subnet: Subnet) {
  const reserved = subnet.prefix < 31 ? ONE : ZERO;
  return { start: subnet.start + reserved, end: subnet.end - reserved };
}

export function availableAddresses(family: AddressFamily, prefix: number) {
  const size = subnetSize(family, prefix);
  return family === 4 && prefix < 31 ? size - TWO : size;
}

interface AddressRange {
  start: bigint;
  end: bigint;
}

/** 每次取从当前位置开始、对齐且完全落在范围内的最大网段。 */
function rangeToCidrs(family: AddressFamily, { start, end }: AddressRange) {
  const subnets: Subnet[] = [];
  while (start <= end) {
    let size = start === ZERO ? subnetSize(family, 0) : start & -start;
    const remaining = end - start + ONE;
    while (size > remaining) size >>= ONE;
    const prefix = addressBits(family) - (size.toString(2).length - 1);
    subnets.push({ family, prefix, start, end: start + size - ONE });
    start += size;
  }
  return subnets;
}

function compareValues(a: bigint, b: bigint) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function mergeSubnets(subnets: Subnet[]) {
  const { family } = subnets[0];
  const ranges: AddressRange[] = [];
  for (const subnet of subnets.sort((a, b) =>
    compareValues(a.start, b.start),
  )) {
    const last = ranges.at(-1);
    if (last && subnet.start <= last.end + ONE) {
      if (subnet.end > last.end) last.end = subnet.end;
    } else {
      ranges.push({ start: subnet.start, end: subnet.end });
    }
  }
  return ranges.flatMap((range) => rangeToCidrs(family, range));
}

function toSingleAddressSubnet(address: Address) {
  return makeSubnet(address, addressBits(address.family));
}

export function createSubnetCalculatorMessages(t: TFunction) {
  function parseIPv4(text: string): bigint {
    const parts = text.split(".");
    if (
      parts.length !== 4 ||
      parts.some(
        (part) => !/^(0|[1-9]\d{0,2})$/.test(part) || Number(part) > 255,
      )
    ) {
      throw new Error(
        t(
          "subnet-calculator:pleaseEnterAValidIpv4AddressOrPoint",
          "请输入有效的 IPv4 地址或点分掩码。",
        ),
      );
    }
    return parts.reduce(
      (value, part) => (value << BigInt(8)) | BigInt(part),
      ZERO,
    );
  }

  function parseIPv6(text: string): bigint {
    const invalid = t(
      "subnet-calculator:pleaseEnterAValidIpv6Address",
      "请输入有效的 IPv6 地址。",
    );
    if (text.includes(".")) {
      const lastColon = text.lastIndexOf(":");
      const v4 = parseIPv4(text.slice(lastColon + 1));
      text = `${text.slice(0, lastColon + 1)}${(v4 >> BigInt(16)).toString(16)}:${(v4 & BigInt(65535)).toString(16)}`;
    }
    const halves = text.split("::");
    const left = halves[0] ? halves[0].split(":") : [];
    const right = halves[1] ? halves[1].split(":") : [];
    const missing = 8 - left.length - right.length;
    const compressed = halves.length === 2;
    if (
      halves.length > 2 ||
      (compressed ? missing < 1 : missing !== 0) ||
      [...left, ...right].some((part) => !/^[\da-f]{1,4}$/i.test(part))
    ) {
      throw new Error(invalid);
    }
    const parts = [...left, ...Array<string>(missing).fill("0"), ...right];
    return parts.reduce(
      (value, part) => (value << BigInt(16)) | BigInt(`0x${part}`),
      ZERO,
    );
  }

  function parseAddress(text: string): Address {
    const value = text.trim();
    if (value.includes(":")) {
      return { family: 6, value: parseIPv6(value) };
    }
    return { family: 4, value: parseIPv4(value) };
  }

  function parsePrefix(text: string, family: AddressFamily) {
    const normalized = text.trim().replace(/^\/\s*/, "");
    const max = addressBits(family);
    if (!/^\d{1,3}$/.test(normalized) || Number(normalized) > max) {
      throw new Error(
        t(
          "subnet-calculator:ipvPrefixLengthMustBeAnIntegerFrom",
          "IPv{{value0}} 前缀长度须为 0 到 {{value1}} 的整数。",
          { value0: family, value1: max },
        ),
      );
    }
    return Number(normalized);
  }

  function prefixFromMask(text: string, wildcard = false) {
    const mask = parseIPv4(text);
    const hostMask = wildcard ? mask : (subnetSize(4, 0) - ONE) ^ mask;
    if ((hostMask & (hostMask + ONE)) !== ZERO) {
      throw new Error(
        wildcard
          ? t(
              "subnet-calculator:label1OfTheWildcardMaskMustBeArranged",
              "通配符掩码的 1 须从右侧连续排列。",
            )
          : t(
              "subnet-calculator:subnetMask1MustBeArrangedContinuouslyFrom",
              "子网掩码的 1 须从左侧连续排列。",
            ),
      );
    }
    return 32 - (hostMask === ZERO ? 0 : hostMask.toString(2).length);
  }

  function parseNetworkInput(text: string) {
    const parts = text.trim().split(/\s*\/\s*|\s+/);
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      throw new Error(
        t(
          "subnet-calculator:pleaseEnterIpAndPrefixesEG192",
          "请输入 IP 和前缀，例如 192.168.1.130/26。",
        ),
      );
    }
    const address = parseAddress(parts[0]);
    const { family } = address;
    const prefix =
      family === 4 && parts[1].includes(".")
        ? prefixFromMask(parts[1])
        : parsePrefix(parts[1], family);
    return { address, prefix };
  }

  function parseSubnet(text: string): Subnet {
    const { address, prefix } = parseNetworkInput(text);
    return makeSubnet(address, prefix);
  }

  function calculateSubnet({
    mode,
    value,
    prefix: prefixInput,
    family,
  }: CalculationInput) {
    const input = value.trim();
    let address: Address | null = null;
    let prefix: number;

    if (mode !== "auto") {
      family = 4;
      prefix = prefixFromMask(input, mode === "wildcard");
      if (prefixInput.trim()) {
        address = parseAddress(prefixInput);
        requireSameFamily(family, address.family);
      }
    } else if (/^\/?\s*\d+$/.test(input)) {
      prefix = parsePrefix(input, family);
    } else if (/[\s/]/.test(input)) {
      ({ address, prefix } = parseNetworkInput(input));
      family = address.family;
    } else if (prefixInput.trim()) {
      address = parseAddress(input);
      family = address.family;
      prefix =
        family === 4 && prefixInput.includes(".")
          ? prefixFromMask(prefixInput.trim())
          : parsePrefix(prefixInput, family);
    } else {
      const parsed = parseAddress(input);
      const hostMask = parsed.value ^ (subnetSize(4, 0) - ONE);
      if (
        parsed.family !== 4 ||
        ((hostMask & (hostMask + ONE)) !== ZERO && !input.startsWith("255."))
      ) {
        throw new Error(
          t(
            "subnet-calculator:pleaseSupplementThePrefixLengthEG24",
            "请补充前缀长度，例如 /24，或粘贴完整的 IP/CIDR。",
          ),
        );
      }
      family = 4;
      prefix = prefixFromMask(input);
    }

    const size = subnetSize(family, prefix);
    return {
      address,
      family,
      prefix,
      size,
      mask: (subnetSize(family, 0) - ONE) ^ (size - ONE),
      wildcard: size - ONE,
      subnet: address ? makeSubnet(address, prefix) : null,
    };
  }

  function requireSameFamily(expected: AddressFamily, actual: AddressFamily) {
    if (expected !== actual) {
      throw new Error(
        t(
          "subnet-calculator:pleaseUseTheSameIpProtocolIpv4And",
          "请使用同一 IP 协议，IPv4 和 IPv6 不能混用。",
        ),
      );
    }
  }

  function positiveInteger(text: string, label: string) {
    const normalized = text.trim();
    if (!/^\d{1,39}$/.test(normalized) || BigInt(normalized) < ONE) {
      throw new Error(
        t(
          "subnet-calculator:mustBeAPositiveInteger",
          "{{value0}}须为大于 0 的整数。",
          { value0: label },
        ),
      );
    }
    return BigInt(normalized);
  }

  function parseLines<T>(
    text: string,
    parse: (value: string, line: number) => T,
  ) {
    if (text.length > MAX_BATCH_LENGTH)
      throw new Error(
        t(
          "subnet-calculator:enterATextThatIsTooLongPlease",
          "输入文本过长，请分批计算。",
        ),
      );
    const values: T[] = [];
    for (const [index, raw] of text.split(/\r\n?|\n/).entries()) {
      const value = raw.trim();
      if (!value) continue;
      if (values.length === MAX_BATCH_LINES) {
        throw new Error(
          t(
            "subnet-calculator:processUpToEntriesPerBatch",
            "最多支持 {{value0}} 条，请分批计算。",
            { value0: MAX_BATCH_LINES },
          ),
        );
      }
      try {
        values.push(parse(value, index + 1));
      } catch (error) {
        throw new Error(
          t("subnet-calculator:line", "第 {{value0}} 行：{{value1}}", {
            value0: index + 1,
            value1: errorMessage(error),
          }),
        );
      }
    }
    if (!values.length)
      throw new Error(
        t(
          "subnet-calculator:pleaseEnterAtLeastOneDataEntry",
          "请至少输入一条数据。",
        ),
      );
    return values;
  }

  function summarizeSubnets(input: SummaryInput) {
    if (input.mode === "range") {
      const first = parseAddress(input.start);
      const last = parseAddress(input.end);
      requireSameFamily(first.family, last.family);
      if (first.value > last.value)
        throw new Error(
          t(
            "subnet-calculator:theInitialIpMustBeLessThanOr",
            "起始 IP 须小于或等于结束 IP。",
          ),
        );
      return rangeToCidrs(first.family, {
        start: first.value,
        end: last.value,
      });
    }

    let family: AddressFamily | undefined;
    const subnets = parseLines(input.list, (value) => {
      const subnet = /[\s/]/.test(value)
        ? parseSubnet(value)
        : toSingleAddressSubnet(parseAddress(value));
      family ??= subnet.family;
      requireSameFamily(family, subnet.family);
      return subnet;
    });
    return mergeSubnets(subnets);
  }

  function inspectSubnets(input: CheckInput) {
    const parent = parseSubnet(input.parent);
    if (input.mode === "overlap") {
      const other = parseSubnet(input.other);
      requireSameFamily(parent.family, other.family);
      let relation = t("subnet-calculator:weReNotTogether", "互不相交");
      if (parent.start === other.start && parent.end === other.end) {
        relation = t("subnet-calculator:theTwoLinksAreTheSame", "两个网段相同");
      } else if (parent.start <= other.start && parent.end >= other.end) {
        relation = t(
          "subnet-calculator:networkAContainsNetworkB",
          "网段 A 包含网段 B",
        );
      } else if (parent.start >= other.start && parent.end <= other.end) {
        relation = t(
          "subnet-calculator:netAByNetworkB",
          "网段 A 被网段 B 包含",
        );
      }
      return { kind: "overlap" as const, parent, other, relation };
    }
    const addresses = parseLines(input.addresses, (value, line) => {
      const address = parseAddress(value);
      requireSameFamily(parent.family, address.family);
      return {
        line,
        address,
        matches: address.value >= parent.start && address.value <= parent.end,
      };
    });
    return { kind: "membership" as const, parent, addresses };
  }

  function allocateVlsm(parent: Subnet, demands: string) {
    if (parent.family !== 4)
      throw new Error(
        t(
          "subnet-calculator:theVlsmHostPlanningRequiresAnIpv4Home",
          "VLSM 主机规划需要 IPv4 母网段。",
        ),
      );
    const requested = parseLines(demands, (value, line) => {
      const match = /^(.{1,80}?)\s+(\d+|\/31)$/.exec(value);
      if (!match)
        throw new Error(
          t(
            "subnet-calculator:pleaseEnterANameAndHostNumberE",
            "请输入名称和主机数，例如 办公 100 或 上联 /31。",
          ),
        );
      const [, name, demand] = match;
      const pointToPoint = demand === "/31";
      const hosts = pointToPoint
        ? TWO
        : positiveInteger(demand, t("subnet-calculator:hosts", "主机数"));
      const needed = pointToPoint ? TWO : hosts + TWO;
      const bits = (needed - ONE).toString(2).length;
      if (bits > 32)
        throw new Error(
          t(
            "subnet-calculator:theRequirementExceedsTheIpv4AllocationCapacity",
            "需求超出 IPv4 可分配容量。",
          ),
        );
      return {
        name,
        hosts,
        line,
        pointToPoint,
        size: ONE << BigInt(bits),
        prefix: 32 - bits,
      };
    });
    requested.sort((a, b) => compareValues(b.size, a.size));
    let next = parent.start;
    const allocations = requested.map(({ size, prefix, ...request }) => {
      // 从对齐的母网段起点按容量降序划分，剩余空间是连续区间。
      const end = next + size - ONE;
      if (end > parent.end) {
        throw new Error(
          t(
            "subnet-calculator:theParentNetworkIsTooSmallToAllocate",
            "母网段容量不足，第 {{value0}} 行「{{value1}}」无法分配。",
            { value0: request.line, value1: request.name },
          ),
        );
      }
      const subnet = { family: parent.family, prefix, start: next, end };
      next = end + ONE;
      return { ...request, subnet };
    });
    return {
      kind: "vlsm" as const,
      parent,
      allocations,
      remaining: rangeToCidrs(parent.family, { start: next, end: parent.end }),
      remainingCount: parent.end - next + ONE,
    };
  }

  function splitSubnet(input: SplitInput) {
    const parent = parseSubnet(input.parent);
    if (input.mode === "vlsm") return allocateVlsm(parent, input.demands);

    const requested =
      input.mode === "count"
        ? positiveInteger(
            input.count,
            t("subnet-calculator:numberOfSubnets", "子网数量"),
          )
        : null;
    const prefix =
      requested === null
        ? parsePrefix(input.prefix, parent.family)
        : parent.prefix +
          (requested === ONE ? 0 : (requested - ONE).toString(2).length);
    if (prefix < parent.prefix || prefix > addressBits(parent.family)) {
      throw new Error(
        t(
          "subnet-calculator:theTargetPrefixMustBeBetweenAndCheck",
          "目标前缀须介于 /{{value0}} 与 /{{value1}}，请检查子网数量或前缀。",
          { value0: parent.prefix, value1: addressBits(parent.family) },
        ),
      );
    }
    const size = subnetSize(parent.family, prefix);
    const count = subnetSize(parent.family, parent.prefix) / size;
    return { kind: "equal" as const, parent, prefix, size, count, requested };
  }

  function equalSubnetAt(
    result: Extract<ReturnType<typeof splitSubnet>, { kind: "equal" }>,
    index: bigint,
  ) {
    const start = result.parent.start + index * result.size;
    return makeSubnet(
      { family: result.parent.family, value: start },
      result.prefix,
    );
  }

  function errorMessage(error: unknown) {
    return error instanceof Error
      ? error.message
      : t(
          "subnet-calculator:couldNotCloseTemporaryFolderS",
          "计算失败，请检查输入。",
        );
  }
  return {
    parseAddress,
    parsePrefix,
    parseSubnet,
    calculateSubnet,
    summarizeSubnets,
    inspectSubnets,
    splitSubnet,
    equalSubnetAt,
    errorMessage,
  };
}
export const {
  parseAddress,
  parsePrefix,
  parseSubnet,
  calculateSubnet,
  summarizeSubnets,
  inspectSubnets,
  splitSubnet,
  equalSubnetAt,
  errorMessage,
} = createSubnetCalculatorMessages(sourceT);
