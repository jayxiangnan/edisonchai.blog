import type { Metadata } from "next";
import { site } from "@/lib/site";

export function siteUrl(path = "/") {
  return new URL(path, site.url).toString();
}
export function seoPage(path: string, title: string, description: string, type: "website" | "article" = "website"): Metadata {
  const url = siteUrl(path);
  const openGraph = type === "article"
    ? { type: "article" as const, title, description, url, siteName: site.name, locale: "zh_CN" }
    : { type: "website" as const, title, description, url, siteName: site.name, locale: "zh_CN" };
  return { title, description, alternates: { canonical: url }, openGraph,
    twitter: { card: "summary", title, description } };
}
export function jsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
export function webpage(path: string, name: string, description: string) {
  return { "@context": "https://schema.org", "@type": "WebPage", "@id": siteUrl(path), url: siteUrl(path), name, description,
    isPartOf: { "@type": "WebSite", "@id": siteUrl("/#website"), name: site.name, url: siteUrl() } };
}
