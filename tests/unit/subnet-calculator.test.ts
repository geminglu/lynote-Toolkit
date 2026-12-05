import { describe, expect, it } from "vitest";

import {
  availableAddresses,
  calculateSubnet,
  equalSubnetAt,
  formatAddress,
  formatCidr,
  formatRange,
  inspectSubnets,
  ipv4HostRange,
  parseAddress,
  splitSubnet,
  summarizeSubnets,
} from "@/app/subnet-calculator/utils";

const calculation = { mode: "auto", family: 4, prefix: "" } as const;
const splitInput = {
  parent: "192.168.1.0/24",
  mode: "vlsm",
  prefix: "",
  count: "",
  demands: "",
} as const;
const summaryInput = { mode: "range", start: "", end: "", list: "" } as const;

describe("子网掩码与地址", () => {
  it.each([
    "192.168.1.130/26",
    "192.168.1.130 / 26",
    "192.168.1.130 255.255.255.192",
  ])("从 %s 计算 IPv4 子网", (value) => {
    const result = calculateSubnet({ ...calculation, value });
    expect(formatCidr(result.subnet!)).toBe("192.168.1.128/26");
    expect(formatAddress(4, result.mask)).toBe("255.255.255.192");
    expect(formatAddress(4, result.wildcard)).toBe("0.0.0.63");
    expect(
      formatRange({ ...result.subnet!, ...ipv4HostRange(result.subnet!) }),
    ).toBe("192.168.1.129 – 192.168.1.190");
    expect(availableAddresses(4, result.prefix)).toBe(BigInt(62));
  });

  it("支持独立的前缀、掩码和显式通配符", () => {
    expect(calculateSubnet({ ...calculation, value: "128.0.0.0" }).prefix).toBe(
      1,
    );
    expect(calculateSubnet({ ...calculation, value: "0.0.0.0" }).prefix).toBe(
      0,
    );
    expect(
      calculateSubnet({ ...calculation, value: "0.0.0.0", mode: "wildcard" })
        .prefix,
    ).toBe(32);
    expect(
      calculateSubnet({ ...calculation, value: "/64", family: 6 }).size,
    ).toBe(BigInt("18446744073709551616"));
    expect(
      calculateSubnet({
        ...calculation,
        value: "192.168.1.130",
        prefix: "255.255.255.192",
      }).prefix,
    ).toBe(26);
    expect(
      calculateSubnet({
        ...calculation,
        value: "0.0.0.63",
        mode: "wildcard",
        prefix: "192.168.1.130",
      }).prefix,
    ).toBe(26);
  });

  it.each([
    ["192.0.2.1/0", "0.0.0.0/0", "4294967294"],
    ["192.0.2.1/31", "192.0.2.0/31", "2"],
    ["192.0.2.1/32", "192.0.2.1/32", "1"],
    ["2001:db8::42/0", "::/0", "340282366920938463463374607431768211456"],
    ["2001:db8::42/64", "2001:db8::/64", "18446744073709551616"],
    ["2001:db8::42/127", "2001:db8::42/127", "2"],
    ["2001:db8::42/128", "2001:db8::42/128", "1"],
  ])("覆盖 %s 的地址边界", (value, cidr, capacity) => {
    const result = calculateSubnet({ ...calculation, value });
    expect(formatCidr(result.subnet!)).toBe(cidr);
    expect(availableAddresses(result.family, result.prefix).toString()).toBe(
      capacity,
    );
  });

  it("格式化最长的零段，相同长度优先左侧，支持 IPv4 映射地址", () => {
    const tied = parseAddress("2001:0:0:1:0:0:2:3");
    expect(formatAddress(6, tied.value)).toBe("2001::1:0:0:2:3");
    const single = parseAddress("2001:db8:1:2:3:4:0:5");
    expect(formatAddress(6, single.value)).toBe("2001:db8:1:2:3:4:0:5");
    const mapped = parseAddress("::FFFF:192.0.2.1");
    expect(formatAddress(6, mapped.value)).toBe("::ffff:192.0.2.1");
    expect(formatAddress(6, mapped.value, true)).toBe(
      "0000:0000:0000:0000:0000:ffff:c000:0201",
    );
  });

  it.each([
    "300.1.1.2/24",
    "192.168.01.2/24",
    "192.168.1.2//24",
    "192.168.1.2/33",
    "192.168.1.2 255.0.255.0",
    "2001::db8::1/64",
    "2001:db8::1/129",
    "2001:db8::1/255.255.255.0",
  ])("拒绝无效输入 %s", (value) => {
    expect(() => calculateSubnet({ ...calculation, value })).toThrow();
  });
});

describe("子网划分与检查", () => {
  it("向上取整所需网段数，并直接计算超大 IPv6 网段的尾部", () => {
    const rounded = splitSubnet({ ...splitInput, mode: "count", count: "3" });
    expect(rounded).toMatchObject({
      kind: "equal",
      prefix: 26,
      count: BigInt(4),
      requested: BigInt(3),
    });
    const ipv6 = splitSubnet({
      ...splitInput,
      parent: "::/0",
      mode: "prefix",
      prefix: "128",
    });
    if (ipv6.kind !== "equal") throw new Error("预期得到等分结果");
    expect(formatCidr(equalSubnetAt(ipv6, ipv6.count - BigInt(1)))).toBe(
      "ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff/128",
    );
    expect(() =>
      splitSubnet({ ...splitInput, mode: "count", count: "257" }),
    ).toThrow(/子网数量/);
  });

  it("按容量降序分配并列出剩余 CIDR，容量不足时指出原始行号", () => {
    const vlsm = splitSubnet({
      ...splitInput,
      demands: "设备 20\n办公 100\n测试 50",
    });
    if (vlsm.kind !== "vlsm") throw new Error("预期得到 VLSM 结果");
    expect(vlsm.allocations.map(({ subnet }) => formatCidr(subnet))).toEqual([
      "192.168.1.0/25",
      "192.168.1.128/26",
      "192.168.1.192/27",
    ]);
    expect(vlsm.remaining.map(formatCidr)).toEqual(["192.168.1.224/27"]);
    expect(() =>
      splitSubnet({ ...splitInput, demands: "办公 100\n测试 100\n设备 20" }),
    ).toThrow(/第 3 行/);
  });

  it("IPv4 点对点分配使用 /31，普通主机需求至少使用 /30", () => {
    const vlsm = splitSubnet({ ...splitInput, demands: "上联 /31\n设备 1" });
    if (vlsm.kind !== "vlsm") throw new Error("预期得到 VLSM 结果");
    expect(vlsm.allocations.map(({ subnet }) => formatCidr(subnet))).toEqual([
      "192.168.1.0/30",
      "192.168.1.4/31",
    ]);
  });

  it("归属判断按地址区间检查，混合协议报告原始行号", () => {
    const input = {
      mode: "membership",
      parent: "192.168.1.128/26",
      other: "",
      addresses: "192.168.1.128\n\n192.168.1.192",
    } as const;
    const result = inspectSubnets(input);
    expect(result).toMatchObject({
      kind: "membership",
      addresses: [
        { line: 1, matches: true },
        { line: 3, matches: false },
      ],
    });
    expect(() =>
      inspectSubnets({ ...input, addresses: "192.168.1.130\n\n::1" }),
    ).toThrow(/第 3 行.*不能混用/);
  });

  it.each([
    ["192.168.1.130/26", "两个网段相同"],
    ["192.168.1.128/27", "网段 A 包含网段 B"],
    ["192.168.1.0/24", "网段 A 被网段 B 包含"],
    ["192.168.1.192/26", "互不相交"],
  ])("比较规范化后的网段 %s", (other, relation) => {
    expect(
      inspectSubnets({
        mode: "overlap",
        parent: "192.168.1.128/26",
        other,
        addresses: "",
      }),
    ).toMatchObject({ kind: "overlap", relation });
  });
});

describe("范围转换与精确汇总", () => {
  it("合并对齐的相邻段、去重和移除子网，保留间隔", () => {
    const result = summarizeSubnets({
      ...summaryInput,
      mode: "merge",
      list: "192.168.1.128/25\n192.168.3.0/24\n192.168.1.0/25\n192.168.1.0/25\n192.168.1.25",
    });
    expect(result.map(formatCidr)).toEqual([
      "192.168.1.0/24",
      "192.168.3.0/24",
    ]);
    expect(() =>
      summarizeSubnets({
        ...summaryInput,
        mode: "merge",
        list: "::/0\n192.168.1.1",
      }),
    ).toThrow(/第 2 行/);
  });

  it.each([
    [
      "192.168.1.10",
      "192.168.1.20",
      [
        "192.168.1.10/31",
        "192.168.1.12/30",
        "192.168.1.16/30",
        "192.168.1.20/32",
      ],
    ],
    ["::", "::ffff", ["::/112"]],
    ["::", "ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff", ["::/0"]],
  ])("转换 %s 到 %s，保持首尾、连续性及总量", (start, end, cidrs) => {
    const first = parseAddress(start).value;
    const last = parseAddress(end).value;
    const result = summarizeSubnets({ ...summaryInput, start, end });
    expect(result.map(formatCidr)).toEqual(cidrs);
    let nextStart = first;
    for (const subnet of result) {
      expect(subnet.start).toBe(nextStart);
      nextStart = subnet.end + BigInt(1);
    }
    expect(nextStart).toBe(last + BigInt(1));
  });

  it("拒绝倒序范围和跨协议地址", () => {
    expect(() =>
      summarizeSubnets({ ...summaryInput, start: "::2", end: "::1" }),
    ).toThrow(/起始 IP/);
    expect(() =>
      summarizeSubnets({ ...summaryInput, start: "::2", end: "192.168.1.1" }),
    ).toThrow(/不能混用/);
  });
});
