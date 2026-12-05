import SiteLayout, { siteMetadata } from "@/components/SiteLayout";
export const metadata = siteMetadata;
export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <SiteLayout locale="zh-CN">{children}</SiteLayout>;
}
