Select a key type and configure its size and encoding. Click **Generate**. Sensitive outputs are hidden initially. Reveal them only when needed; copying or downloading uses the original value even while it is hidden.

| Type         | Use                                                      |
| ------------ | -------------------------------------------------------- |
| API key      | Random credentials and test tokens                       |
| JWT secret   | Shared key for HMAC-signed JWTs                          |
| AES-256      | A 256-bit symmetric key                                  |
| HMAC-SHA256  | Message authentication with a shared secret              |
| RSA key pair | A public and private key for the supported RSA operation |

Plain-text length counts output characters. Encoded modes start with random bytes, so their output lengths depend on the encoding. Hex, Base64 and Base64URL represent bytes; PEM and JWK represent keys for exchange with other systems.

Keys are generated with the browser’s Web Crypto API and held in page memory. Refreshing clears them. Keep private keys and shared secrets confidential after copying or downloading them.

## Related tools

- [Hash Generator](/en/hash-generator)
- [RSA Toolkit](/en/rsa-tool)
- [JSON Formatter](/en/json-formatting)
