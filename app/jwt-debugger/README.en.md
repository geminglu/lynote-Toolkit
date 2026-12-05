Paste a three-part JWT and choose **Decode JWT** to inspect the header, payload and signature. The header identifies the algorithm. The payload contains claims. Both segments are readable without a verification key.

The time panel checks expiration (`exp`), not-before (`nbf`) and issued-at (`iat`) as Unix timestamps in seconds. Clock tolerance accounts for small differences between the local clock and the issuer.

## Verify a signature

Enable verification and enter the issuer’s matching key. HS256, HS384 and HS512 use a shared secret. RS256, RS384 and RS512 use an RSA public key in PEM or JWK format. The signed input is the original encoded `header.payload` string. Editing either segment changes that input.

A decoded payload can still have an invalid signature. Check the algorithm, key, original token and timestamps separately. An unsigned token declaring `alg=none` has no signature protection. This tool handles signed JWTs rather than encrypted JWE payloads. Token and key material stay in the browser.

## Examples

```text
header.payload.signature
```

```ts
const token = "header.payload.signature";
const [, payload] = token.split(".");

const json = Buffer.from(payload, "base64url").toString("utf8");

console.log(JSON.parse(json));
```

```ts
import { createHmac, timingSafeEqual } from "node:crypto";

const secret = "demo-secret";
const token = "header.payload.signature";
const [header, payload, signature] = token.split(".");
const signingInput = `${header}.${payload}`;

const expected = createHmac("sha256", secret)
  .update(signingInput, "utf8")
  .digest("base64url");

console.log(timingSafeEqual(Buffer.from(signature), Buffer.from(expected)));
```

## Related tools

- [Key Generator](/en/key-generator)
- [RSA Toolkit](/en/rsa-tool)
- [JSON Formatter](/en/json-formatting)
