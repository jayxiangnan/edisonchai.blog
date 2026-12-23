import "server-only";
import { createHash } from "node:crypto";
import { XMLParser } from "fast-xml-parser";
import { getDocument, putDocument } from "@/lib/database/store";
import type { Article } from "@/lib/content/types";
import { readingMinutes } from "@/lib/reading-time";
import { classifyNews, newsFeeds } from "@/lib/news-feeds";
import { translateFullNews } from "@/lib/libretranslate";

type FeedEntry = Record<string, unknown>;
const parser = new XMLParser({ ignoreAttributes: false, processEntities: false });
const entities: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

export function plainFeedText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, key: string) => {
      if (key.startsWith("#")) {
        const n = key[1]?.toLowerCase() === "x" ? parseInt(key.slice(2), 16) : Number(key.slice(1));
        return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : " ";
      }
      return entities[key.toLowerCase()] ?? match;
    })
    .replace(/\s+/g, " ")
    .trim();
}

function feedBody(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .split(/<\/(?:p|div|h[1-6]|li|blockquote)>|<br\s*\/?>/i)
    .map(plainFeedText)
    .filter(Boolean)
    .join("\n\n");
}

function entryLink(entry: FeedEntry): string {
  const link = entry.link;
  if (typeof link === "string") return link;
  const links = Array.isArray(link) ? link : [link];
  const alternate = links.find(
    (v) => v && typeof v === "object" && (!v["@_rel"] || v["@_rel"] === "alternate"),
  );
  return alternate?.["@_href"] ?? "";
}

async function fetchFeed(url: string): Promise<string> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(20000),
    redirect: "error",
    headers: {
      "User-Agent": "EdisonChaiFeedReader/1.0",
      Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml",
    },
  });
  if (!response.ok || !response.body) throw new Error("FEED_HTTP_ERROR");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 3_000_000) {
      await reader.cancel();
      throw new Error("FEED_TOO_LARGE");
    }
    chunks.push(value);
  }
  const xml = Buffer.concat(chunks).toString("utf8");
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error("UNSUPPORTED_XML");
  return xml;
}

export async function importNews() {
  const results: Array<{ source: string; added: number; translated: number; failed: boolean }> = [];
  for (const feed of newsFeeds) {
    // Summary-only feeds cannot produce publishable full-text articles.
    if (!feed.fullText) {
      results.push({ source: feed.name, added: 0, translated: 0, failed: false });
      continue;
    }
    let added = 0,
      translatedCount = 0;
    try {
      const parsed = parser.parse(await fetchFeed(feed.url)) as {
        rss?: { channel?: { item?: unknown } };
        feed?: { entry?: unknown };
      };
      const raw = parsed.rss?.channel?.item ?? parsed.feed?.entry;
      const entries = (Array.isArray(raw) ? raw : raw ? [raw] : []).slice(0, 12) as FeedEntry[];
      for (const entry of entries) {
        const title = plainFeedText(entry.title).slice(0, 500);
        const full = feed.fullText ? feedBody(entry["content:encoded"] ?? entry.content) : "";
        // Only publish full-text feeds; summaries can be linked by editors separately.
        if (!full) continue;
        const body = full;
        const contentScope = "full" as const;
        let url: URL;
        try {
          url = new URL(entryLink(entry));
        } catch {
          continue;
        }
        if (!title || !body || url.protocol !== "https:" || url.username || url.password) continue;
        url.hash = "";
        const sourceUrl = url.toString();
        const slug = `feed-${createHash("sha256").update(sourceUrl).digest("hex").slice(0, 24)}`;
        const existing = getDocument<Article>("news", slug);
        const upgraded = existing && contentScope === "full" && existing.contentScope !== "full";
        const category = classifyNews(title, body, feed.category);
        if (
          existing &&
          !upgraded &&
          (existing.translationPairs?.length || !process.env.LIBRETRANSLATE_URL)
        ) {
          if (existing.category !== category || !existing.contentScope)
            putDocument("news", slug, {
              ...existing,
              category,
              contentScope: existing.contentScope ?? "excerpt",
            });
          continue;
        }
        const translated = await translateFullNews(title, body, feed.language);
        if (existing) {
          if (translated || upgraded) {
            putDocument("news", slug, {
              ...existing,
              body,
              contentScope,
              category,
              description: (translated?.body ?? body).slice(0, 220),
              readingTime: readingMinutes(body),
              originalTitle: existing.originalTitle ?? title,
              translatedBody: translated?.body,
              translationPairs: translated?.pairs,
              title: translated?.title ?? title,
            });
            if (translated) translatedCount++;
          }
          continue;
        }
        const dateValue = new Date(String(entry.pubDate ?? entry.published ?? entry.updated ?? ""));
        if (Number.isNaN(dateValue.getTime())) continue;
        const item: Article = {
          slug,
          title: translated?.title ?? title,
          description: (translated?.body ?? body).slice(0, 220),
          date: dateValue.toISOString().slice(0, 10),
          category,
          contentScope,
          tags: [],
          featured: false,
          draft: false,
          readingTime: readingMinutes(body),
          media: [],
          body,
          sourceUrl,
          sourceName: feed.name,
          originalLanguage: feed.language,
          originalTitle: title,
          translatedBody: translated?.body,
          translationPairs: translated?.pairs,
        };
        putDocument("news", slug, item);
        added++;
        if (translated) translatedCount++;
      }
      results.push({ source: feed.name, added, translated: translatedCount, failed: false });
    } catch {
      results.push({ source: feed.name, added, translated: translatedCount, failed: true });
    }
  }
  return results;
}
