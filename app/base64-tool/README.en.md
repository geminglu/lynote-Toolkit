Choose the input format, enter a value or select a file, then choose the primary output. The result updates as you type. Inspect the text, hex and byte views to check the actual contents before copying or downloading an output.

- **Text** encodes the input as UTF-8. The text preview encoding controls how decoded bytes are displayed.
- **Base64** uses the standard alphabet. **Base64URL** uses `-` and `_` in place of `+` and `/`. JWT segments commonly omit trailing `=`. Enable automatic padding when needed.
- **Data URL** reads a media type and payload. When generating one, check the configured MIME type.
- **File** reads the raw bytes of one file locally. Use the hex preview for binary content.

Line-by-line mode treats each line as a separate value. It applies to text, Base64, Base64URL and JWT segments. Files and data URLs are processed as one input. Encoding changes the representation of data and provides no confidentiality.

## Examples

```ts
const text = "hello world";
const base64 = Buffer.from(text, "utf8").toString("base64");

console.log(base64);
```

```ts
const input = "SGVsbG8tV29ybGQ";
const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");

console.log(Buffer.from(padded, "base64").toString("utf8"));
```

## Related tools

- [URL Codec](/en/url-encoder)
- [JWT Debugger](/en/jwt-debugger)
- [Hash Generator](/en/hash-generator)
