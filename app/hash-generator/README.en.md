Choose **Hash** to calculate an unkeyed digest or **HMAC** to authenticate a message with a shared secret. Enter UTF-8 text or select one file up to 512 MB. Select one or more algorithms, choose an output encoding and generate the results. Files are processed locally in chunks.

SHA-256, SHA-384 and SHA-512 produce different digest lengths. Choose the algorithm required by the receiving system. MD5 and SHA-1 are available for legacy workflows. For HMAC, both ends must use the same algorithm, input bytes and secret. Spaces and line breaks in the secret are significant.

## Compare results

Enter an expected digest in the selected format to check for an exact match. Hex, Base64 and Base64URL encode the digest bytes differently. When investigating a mismatch, check the text encoding, line endings, chosen file and output format. You can copy or download individual results.

## Examples

```ts
import { createHash } from "node:crypto";

const content = "hello world";

const hash = createHash("sha256").update(content, "utf8").digest("hex");

console.log(hash);
```

```ts
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";

const stream = createReadStream("./example.zip");
const hash = createHash("sha512");

stream.on("data", (chunk) => {
  hash.update(chunk);
});

stream.on("end", () => {
  console.log(hash.digest("base64"));
});
```

```ts
import { createHmac } from "node:crypto";

const secret = "demo-secret";
const payload = '{"event":"ping"}';

const signature = createHmac("sha256", secret)
  .update(payload, "utf8")
  .digest("hex");

console.log(signature);
```

```ts
import { createHmac } from "node:crypto";

const signature = createHmac("md5", "legacy-secret")
  .update("demo", "utf8")
  .digest("base64");

console.log(signature);
```

```ts
const content = "hello world";
const bytes = new TextEncoder().encode(content);
const digest = await crypto.subtle.digest("SHA-256", bytes);

const hex = Array.from(new Uint8Array(digest), (value) =>
  value.toString(16).padStart(2, "0"),
).join("");

console.log(hex);
```

```bash
openssl dgst -sha384 ./example.zip
```

```bash
openssl dgst -sha1 -hmac "legacy-secret" ./example.txt
```

## Related tools

- [Key Generator](/en/key-generator)
- [RSA Toolkit](/en/rsa-tool)
- [JSON Formatter](/en/json-formatting)
