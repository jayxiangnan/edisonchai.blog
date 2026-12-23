export const newsCategories = [
  "科技",
  "AI",
  "科学人文",
  "NBA",
  "历史人物",
  "汽车",
  "机器人",
] as const;
export type NewsCategory = (typeof newsCategories)[number];

// Full text is used only for feeds explicitly configured for republication.
// Other sources retain their provided excerpt and a link to the publisher.
export const newsFeeds: Array<{
  name: string;
  url: string;
  language: "en" | "zh";
  category: NewsCategory;
  fullText?: boolean;
}> = [
  { name: "GitHub Blog", url: "https://blog.github.com/feed/", language: "en", category: "科技" },
  {
    name: "NASA",
    url: "https://www.nasa.gov/news-release/feed/",
    language: "en",
    category: "科学人文",
    fullText: true,
  },
  {
    name: "MIT Technology Review",
    url: "https://www.technologyreview.com/feed/",
    language: "en",
    category: "科技",
  },
  {
    name: "Google Research",
    url: "https://research.google/blog/rss/",
    language: "en",
    category: "AI",
  },
  { name: "arXiv AI", url: "https://rss.arxiv.org/rss/cs.AI", language: "en", category: "AI" },
  {
    name: "arXiv Robotics",
    url: "https://rss.arxiv.org/rss/cs.RO",
    language: "en",
    category: "机器人",
  },
  {
    name: "ESPN NBA",
    url: "https://www.espn.com/espn/rss/nba/news",
    language: "en",
    category: "NBA",
  },
  {
    name: "Smithsonian Magazine",
    url: "https://www.smithsonianmag.com/rss/latest_articles/",
    language: "en",
    category: "历史人物",
  },
  {
    name: "Toyota Newsroom",
    url: "https://pressroom.toyota.com/feed/",
    language: "en",
    category: "汽车",
  },
];

export function classifyNews(title: string, body: string, fallback: NewsCategory): NewsCategory {
  const text = `${title} ${body.slice(0, 400)}`;
  const rules: Array<[NewsCategory, RegExp]> = [
    ["NBA", /\bNBA\b|basketball|篮球/i],
    ["机器人", /\brobot(?:ics|ic|s)?\b|机器人|機器人/i],
    ["汽车", /\b(automotive|vehicle|automobile|car|toyota|evs)\b|汽车|電動車/i],
    ["历史人物", /\b(archaeology|historical|history|dynasty|biography)\b|历史|历史人物/i],
    ["AI", /\b(AI|artificial intelligence|LLM|machine learning|neural network)\b|人工智能|大模型/i],
    ["科学人文", /\b(science|scientific|NASA|space|culture|humanities)\b|科学|人文/i],
  ];
  return rules.find(([, pattern]) => pattern.test(text))?.[0] ?? fallback;
}
