Enter `192.168.1.130/26` or `192.168.1.130 255.255.255.192` to see the network CIDR, subnet and wildcard masks, broadcast address and host capacity. Enter a mask or prefix on its own to convert it. Select wildcard mode when interpreting a value such as `0.0.0.63`.

Enter `2001:db8::42/64` for the compressed and expanded IPv6 address, range and exact capacity. Ordinary IPv4 subnets reserve network and broadcast addresses. A /31 provides two point-to-point endpoints; a /32 contains one address.

## Plan subnets

Split a parent block by target prefix or required subnet count. The count rounds up to a power of two. For IPv4 VLSM, enter one name and host count per line, such as `Office 100`. Use `Uplink /31` for a point-to-point link. Browse or copy individual allocations and pages of results.

## Check membership and aggregate

Enter one IP per line for membership checks, or compare two networks for equality, containment or separation. Convert an inclusive IP range into CIDRs, or aggregate a list of addresses and CIDRs using one IP version. Aggregation merges redundant and aligned adjacent ranges while preserving gaps.

See [IPv4 point-to-point links](https://www.rfc-editor.org/rfc/rfc3021.html), [IPv6 addressing](https://www.rfc-editor.org/rfc/rfc4291.html) and [IPv6 text representation](https://www.rfc-editor.org/rfc/rfc5952.html).
