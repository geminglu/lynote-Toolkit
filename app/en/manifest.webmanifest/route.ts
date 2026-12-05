import { siteManifest } from "@/lib/site-manifest";
export const dynamic = "force-static";
export function GET() {
  return Response.json(siteManifest("en"), {
    headers: { "Content-Type": "application/manifest+json" },
  });
}
