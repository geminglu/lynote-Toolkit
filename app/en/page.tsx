import HomePage from "@/components/HomePage";
import { homeMetadata } from "@/lib/home-metadata";
export const generateMetadata = () => homeMetadata("en");
export default function Page() {
  return <HomePage locale="en" />;
}
