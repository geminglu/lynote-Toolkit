Choose **Full URL**, **Parameter value** or **Query string**, then encode, decode or parse the input. Full URL mode uses encodeURI/decodeURI and keeps structural separators. Parameter value mode uses encodeURIComponent/decodeURIComponent so a nested value such as redirect_uri can be embedded in another URL.

Query string mode processes each key and value individually. Duplicate keys, empty values and parameter order are preserved. Enable the plus-to-space option when reading form-encoded input. Disable it when a literal plus sign is significant.

## Inspect a URL

Enter an absolute URL with a scheme to inspect its structure and query parameters. Copy the normalized URL, reconstructed query or individual results. If decoding fails, check for incomplete percent escapes and confirm whether the input is a whole URL or a single value. Inputs and results are processed locally and cleared on refresh.

## Examples

```text
https://example.com/callback?redirect_uri=https://foo.com/done&name=张三
```

```text
a=1&a=2&redirect_uri=https%3A%2F%2Fdemo.com%2Fdone&empty=
```

```text
name=zhang+san&city=bei+jing
```

```text
redirect_uri=https%3A%2F%2Ffoo.com%2Fdone
```

```text
a=1&a=2
```

```ts
const redirectUri = "https://foo.com/done?a=1&b=2";

console.log(encodeURIComponent(redirectUri));
```

```ts
const url = new URL(
  "https://example.com/callback?name=%E5%BC%A0%E4%B8%89&token=abc",
);

console.log(url.pathname);
console.log(url.searchParams.get("name"));
```

## Related tools

- [JSON Formatter](/en/json-formatting)
- [JWT Debugger](/en/jwt-debugger)
- [Hash Generator](/en/hash-generator)
