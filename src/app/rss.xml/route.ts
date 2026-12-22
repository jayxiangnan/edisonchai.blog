export const dynamic = "force-dynamic";

import { articles } from "@/lib/content";
import { site } from "@/lib/site";

export function GET() {
  const items = articles()
    .map((p) => `<item><title><![CDATA[${p.title}]]></title><link>${site.url}/blog/${p.slug}</link><description><![CDATA[${p.description}]]></description><pubDate>${new Date(p.date).toUTCString()}</pubDate></item>`)
    .join("");
  return new Response(
    `<?xml version="1.0"?><rss version="2.0"><channel><title>${site.name}</title><link>${site.url}</link><description>${site.description}</description>${items}</channel></rss>`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
}
