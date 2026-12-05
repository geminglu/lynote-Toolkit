This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `components/HomePage.tsx`. The page auto-updates as you edit the file.

## 多语言技术方案

首页、工具目录和 14 个工具页各导出中英文两份 HTML。简体中文沿用原地址，例如 `/base64-tool`，英文使用 `/en/base64-tool`。URL 决定页面语言，语言切换保留当前页面、查询参数和锚点。部署到 GitHub Pages 时由 Next.js 统一添加项目子路径。

| 内容             | 实现位置                                             | 维护方式                                                                                            |
| ---------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 页面路由与 SEO   | `app/(zh)`、`app/en`、`lib/seo.ts`                   | 两套路由共用页面组件和工具清单，构建时生成各自的标题、描述、canonical 和 hreflang。                 |
| 界面与错误提示   | `locales/{zh-CN,en}`                                 | 通用控件放在 `common`，首页和工具目录分别使用 `home`、`catalog`，每个工具使用与路由同名的命名空间。 |
| 服务端与交互组件 | `lib/i18n-server.ts`、`components/LocalizedPage.tsx` | 静态渲染使用绑定到语言和命名空间的翻译函数，交互组件通过 Provider 读取当前页面资源。                |
| 工具帮助         | `app/<工具>/README.md`、`README.en.md`               | 同步维护两种语言的说明和相关工具链接。                                                              |

新增文案时，使用静态翻译键和中文默认值，例如 `t("common:copy", "复制")`。将数量、文件名等变量作为插值传入整句。运行 `pnpm exec i18next-cli extract` 提取键，再补齐对应英文资源。

使用 Node.js 22 及以上版本。运行 `pnpm i18n:check` 检查提取结果、翻译进度和占位符，运行 `pnpm build && pnpm test:static` 检查双语静态产物，运行 `pnpm test:e2e` 验证浏览器中的语言切换、工具交互和离线访问。

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
