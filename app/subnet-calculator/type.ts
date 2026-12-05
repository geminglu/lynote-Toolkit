/** 用整数表示地址，以便 IPv4 与 IPv6 共用网段运算。 */
export type AddressFamily = 4 | 6;

export interface Address {
  family: AddressFamily;
  value: bigint;
}

export interface Subnet {
  family: AddressFamily;
  prefix: number;
  start: bigint;
  end: bigint;
}

export type MaskMode = "auto" | "mask" | "wildcard";

export interface CalculationInput {
  mode: MaskMode;
  value: string;
  prefix: string;
  family: AddressFamily;
}

export type SplitMode = "prefix" | "count" | "vlsm";

export interface SplitInput {
  parent: string;
  mode: SplitMode;
  prefix: string;
  count: string;
  demands: string;
}

export type CheckMode = "membership" | "overlap";

export interface CheckInput {
  mode: CheckMode;
  parent: string;
  addresses: string;
  other: string;
}

export type SummaryMode = "range" | "merge";

export interface SummaryInput {
  mode: SummaryMode;
  start: string;
  end: string;
  list: string;
}
