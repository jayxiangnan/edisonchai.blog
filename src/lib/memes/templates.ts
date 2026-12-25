export type MemeTemplate = {
  id: string;
  title: string;
  caption: string;
  aliases: string[];
  image: string;
  description: string;
  embeddedCaption?: boolean;
  category?: string;
  editable?: boolean;
  downloadable?: boolean;
  attribution?: string;
};

export const memeTemplates: MemeTemplate[] = [
  {
    id: "ding-qing",
    category: "影视",
    title: "丁青 · 一起走啊",
    caption: "瘦巴巴的老爷们，一起走啊",
    aliases: ["瘦巴巴的老爷们 一起走啊", "瘦巴巴的老爷们", "丁青", "新世界", "一起走啊", "韩国 黑帮 西装"],
    image: "/memes/ding-qing-scene.png",
    description: "丁青戴墨镜穿白西装的经典表情包画面",
    embeddedCaption: true,
  },
  {
    id: "cat-stare",
    category: "动物",
    title: "猫咪凝视",
    caption: "你再说一遍？",
    aliases: ["猫猫", "猫咪", "震惊", "你再说一遍", "无语", "cat"],
    image: "/memes/cat-stare.svg",
    description: "睁大眼睛的橘猫插画",
  },
  {
    id: "duck-yes",
    category: "动物",
    title: "小鸭点头",
    caption: "好的，收到",
    aliases: ["小鸭", "鸭子", "好的", "收到", "同意", "点头", "duck"],
    image: "/memes/duck-yes.svg",
    description: "举翅回应的黄色小鸭插画",
  },
  {
    id: "panda-tired",
    category: "动物",
    title: "熊猫叹气",
    caption: "我太难了",
    aliases: ["熊猫", "累了", "我太难了", "叹气", "崩溃", "panda"],
    image: "/memes/panda-tired.svg",
    description: "趴在桌边叹气的熊猫插画",
  },
  {
    id: "bear-happy", title: "开心小熊", category: "动物", caption: "开心！",
    aliases: ["开心", "快乐", "高兴", "庆祝", "happy", "熊"], image: "/memes/bear-happy.svg",
    description: "张开双臂开心的小熊插画",
  },
  {
    id: "rabbit-shock", title: "震惊兔兔", category: "情绪", caption: "什么？",
    aliases: ["震惊", "惊讶", "吃惊", "什么", "兔子", "兔兔", "shock"], image: "/memes/rabbit-shock.svg",
    description: "睁大眼睛的兔子插画",
  },
  {
    id: "bear-sorry", title: "小熊道歉", category: "日常", caption: "对不起",
    aliases: ["抱歉", "对不起", "不好意思", "认错", "sorry", "熊"], image: "/memes/bear-sorry.svg",
    description: "低头道歉的小熊插画",
  },
];

export function searchMemes(query: string, templates: MemeTemplate[] = memeTemplates): MemeTemplate[] {
  const normalize = (s: string) => s.toLowerCase().normalize("NFKC").replace(/[\s\p{P}\p{S}]/gu, "");
  const q = normalize(query);
  if (!q) return templates;
  return templates.map(template => {
    const terms = [template.title, template.caption, ...template.aliases].map(normalize).filter(Boolean);
    const score = Math.max(...terms.map(term => {
      if (term === q) return 100;
      if (term.includes(q) || q.includes(term)) return 80;
      // Match overlapping Chinese bigrams to tolerate punctuation and partial wording.
      const grams = (v: string) => new Set(Array.from({ length: Math.max(0, v.length - 1) }, (_, i) => v.slice(i, i + 2)));
      const a = grams(q), b = grams(term);
      const overlap = [...a].filter(g => b.has(g)).length;
      return overlap >= 2 ? 40 + overlap / Math.max(a.size, b.size) * 30 : 0;
    }));
    return { template, score };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score).map(item => item.template);
}
