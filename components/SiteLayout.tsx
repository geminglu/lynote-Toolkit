import "@/app/globals.css";
import Providers from "@/components/providers";
import type { Locale } from "@/lib/locale";
import { SITE_NAME, SITE_ORIGIN, SITE_TITLE } from "@/lib/seo";
import type { Metadata } from "next";
import Script from "next/script";

const GA_MEASUREMENT_ID = "G-ERN3YJERY6";

export const siteMetadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: SITE_TITLE,
    template: "%s | Lynote Toolkit",
  },
  applicationName: SITE_NAME,
  referrer: "origin-when-cross-origin",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
  locale,
}: Readonly<{
  children: React.ReactNode;
  locale: Locale;
}>) {
  const enableAnalytics =
    process.env.NODE_ENV === "production" &&
    process.env.GITHUB_EVENT_NAME !== "pull_request" &&
    process.env.VERCEL_ENV !== "preview";

  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
        {enableAnalytics && (
          <>
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag() { window.dataLayer.push(arguments); }
                gtag('js', new Date());
                gtag('config', '${GA_MEASUREMENT_ID}');
              `}
            </Script>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
              strategy="afterInteractive"
              fetchPriority="low"
            />
          </>
        )}
      </body>
    </html>
  );
}
