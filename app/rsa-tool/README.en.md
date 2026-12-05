Choose encryption, decryption, signing, verification or key inspection. Paste a PEM or RSA JWK key. Inspecting a key shows its type, size and usages. A public key can be shared; keep private keys confidential.

## Encrypt and decrypt

RSA-OAEP encrypts short UTF-8 messages with the public key and decrypts with the private key. Both ends must use the same hash. The maximum input length depends on the hash and key size. Use the displayed limit when wrapping a short value. Select Base64, Base64URL or hex to match the ciphertext format.

## Sign and verify

Sign the original message with the private key and verify with the corresponding public key. Choose RSASSA-PKCS1-v1_5 or RSA-PSS and the same digest algorithm on both ends. For RSA-PSS, the salt length must also match. A signature mismatch can arise from different input bytes, encoding, keys or parameters.

All operations use the browser’s Web Crypto API. Copy or download results before refreshing if you need to keep them.

## Examples

```ts
import { publicEncrypt } from "node:crypto";

const ciphertext = publicEncrypt(publicKeyPem, Buffer.from("hello", "utf8"));

console.log(ciphertext.toString("base64"));
```

```ts
import { createSign } from "node:crypto";

const sign = createSign("RSA-SHA256");
sign.update("hello world", "utf8");
sign.end();

console.log(sign.sign(privateKeyPem, "base64"));
```

```bash
openssl dgst -sha256 -verify public.pem -signature sign.bin message.txt
```

## Related tools

- [Key Generator](/en/key-generator)
- [JSON Formatter](/en/json-formatting)
- [Hash Generator](/en/hash-generator)
