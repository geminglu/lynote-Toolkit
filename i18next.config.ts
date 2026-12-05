import { defineConfig } from "i18next-cli";
export default defineConfig({
  locales: ["zh-CN", "en"],
  extract: {
    defaultNS: "common",
    preservePatterns: ["catalog:*"],
    input: "{app,components,lib}/**/*.{js,ts,tsx}",
    output: "locales/{{language}}/{{namespace}}.json",
  },
});
