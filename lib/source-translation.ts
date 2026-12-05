import { createInstance } from "i18next";
// 独立调用工具函数时沿用中文，确保已有调用者得到相同的错误和说明。
const source = createInstance();
void source.init({
  lng: "zh-CN",
  fallbackLng: false,
  resources: {},
  initAsync: false,
  interpolation: { escapeValue: false },
});
export const sourceT = source.getFixedT("zh-CN");
