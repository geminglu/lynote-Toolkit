import HomePage from "@/components/HomePage";
import { homeMetadata } from "@/lib/home-metadata";
export const generateMetadata = () => homeMetadata("zh-CN");
export default function Page() {
  return <HomePage locale="zh-CN" />;
}
