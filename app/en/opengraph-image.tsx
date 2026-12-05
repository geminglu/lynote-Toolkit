import { socialImage } from "../opengraph-image";
export { contentType, size } from "../opengraph-image";
export const dynamic = "force-static";
export default function Image() {
  return socialImage("en");
}
