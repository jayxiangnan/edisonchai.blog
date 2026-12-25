export type GiphyItem = { id: string; title: string; preview: string; url: string };
type GiphyResponse = { data?: { id: string; title: string; url: string; images?: { fixed_height?: { url?: string } } }[] };

export async function searchGiphy(key: string, query: string, signal: AbortSignal): Promise<GiphyItem[]> {
  const url = new URL(`https://api.giphy.com/v1/${query ? "gifs/search" : "gifs/trending"}`);
  url.searchParams.set("api_key", key);
  url.searchParams.set("limit", "24");
  url.searchParams.set("rating", "g");
  if (query) url.searchParams.set("q", query);
  const response = await fetch(url, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("在线素材搜索失败");
  const data = await response.json() as GiphyResponse;
  return (data.data ?? []).flatMap(item => {
    const preview = item.images?.fixed_height?.url;
    return preview && /^https:\/\/(?:[a-z0-9-]+\.)*giphy\.com\//i.test(preview) &&
      /^https:\/\/(?:[a-z0-9-]+\.)*giphy\.com\//i.test(item.url)
      ? [{ id: item.id, title: item.title || "GIPHY 表情", preview, url: item.url }] : [];
  });
}
