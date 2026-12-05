import SiteLayout, { siteMetadata } from "@/components/SiteLayout";
import { withBasePath } from "@/lib/seo";
export const metadata = {
  ...siteMetadata,
  manifest: withBasePath("/manifest.webmanifest"),
};
export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <SiteLayout locale="zh-CN">{children}</SiteLayout>;
}
