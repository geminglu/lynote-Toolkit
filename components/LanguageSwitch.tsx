"use client";
import { localizedPath } from "@/lib/locale";
import Link from "next/link";
import { usePathname } from "next/navigation";
export default function LanguageSwitch() {
  const pathname = usePathname();
  const english = pathname === "/en" || pathname.startsWith("/en/");
  const locale = english ? "zh-CN" : "en";
  const target = localizedPath(
    english ? pathname.slice(3) || "/" : pathname,
    locale,
  );
  return (
    <Link
      lang={locale}
      hrefLang={locale}
      href={target}
      className="shrink-0 rounded-lg border px-3 py-2 text-sm"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        const url = new URL(event.currentTarget.href);
        url.search = window.location.search;
        url.hash = window.location.hash;
        event.preventDefault();
        window.location.assign(url);
      }}
    >
      {english ? "简体中文" : "English"}
    </Link>
  );
}
