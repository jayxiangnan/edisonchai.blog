export type MemeTemplate = {
  id: string;
  title: string;
  caption: string;
  aliases: string[];
  image: string;
  description: string;
  embeddedCaption?: boolean;
};

export const memeTemplates: MemeTemplate[] = [
  {
    id: "ding-qing",
    title: "丁青 · 一起走啊",
    caption: "瘦巴巴的老爷们，一起走啊",
    aliases: ["瘦巴巴的老爷们 一起走啊", "瘦巴巴的老爷们", "丁青", "新世界", "一起走啊", "韩国 黑帮 西装"],
    image: "/memes/ding-qing-scene.png",
    description: "丁青戴墨镜穿白西装的经典表情包画面",
    embeddedCaption: true,
  },
  {
    id: "cat-stare",
    title: "猫咪凝视",
    caption: "你再说一遍？",
    aliases: ["猫猫", "猫咪", "震惊", "你再说一遍", "无语", "cat"],
    image: "/memes/cat-stare.svg",
    description: "睁大眼睛的橘猫插画",
  },
  {
    id: "duck-yes",
    title: "小鸭点头",
    caption: "好的，收到",
    aliases: ["小鸭", "鸭子", "好的", "收到", "同意", "点头", "duck"],
    image: "/memes/duck-yes.svg",
    description: "举翅回应的黄色小鸭插画",
  },
  {
    id: "panda-tired",
    title: "熊猫叹气",
    caption: "我太难了",
    aliases: ["熊猫", "累了", "我太难了", "叹气", "崩溃", "panda"],
    image: "/memes/panda-tired.svg",
    description: "趴在桌边叹气的熊猫插画",
  },
];

export function searchMemes(query: string): MemeTemplate[] {
  const normalize = (s: string) => s.toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "");
  const q = normalize(query);
  if (!q) return memeTemplates;
  return memeTemplates.map((template) => {
    const terms = [template.title, template.caption, ...template.aliases].map(normalize);
    const score = Math.max(...terms.map((term) => term === q ? 100 : term.includes(q) || q.includes(term) ? 70 : 0));
    return { template, score };
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score).map(({ template }) => template);
}
