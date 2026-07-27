import { seedCovers } from "./covers";

export const QUOTE_TOPICS = ["片刻", "观点", "故事", "方法"] as const;

export type QuoteTopic = (typeof QUOTE_TOPICS)[number];

export type QuoteCard = {
  id: string;
  issue: string;
  excerpt: string;
  podcastTitle: string;
  episodeTitle: string;
  timestamp?: string;
  topic: QuoteTopic;
  contributor: string;
  context: string;
  url: string;
  accent: string;
};

const byTitle = new Map(seedCovers.map((cover) => [cover.title, cover]));

function podcast(title: string) {
  const cover = byTitle.get(title);
  if (!cover) throw new Error("Missing demo podcast: " + title);
  return cover;
}

export const demoQuoteCards: QuoteCard[] = [
  {
    id: "quote-demo-001",
    issue: "CARD 001",
    excerpt: "有些声音不会留在播放进度里。它会跟着你走一段路，然后在某个时刻重新响起。",
    podcastTitle: "宇宙乘客",
    episodeTitle: "演示单集：那些被我们随身带走的话",
    timestamp: "24:18",
    topic: "片刻",
    contributor: "Kaia",
    context: "这是一段用于验证卡片信息层级的演示文案，并非节目原话。",
    url: podcast("宇宙乘客").url,
    accent: podcast("宇宙乘客").accent,
  },
  {
    id: "quote-demo-002",
    issue: "CARD 002",
    excerpt: "真正重要的判断，往往不是选了什么，而是你愿意为这个选择放弃什么。",
    podcastTitle: "不合时宜",
    episodeTitle: "演示单集：在不确定里做选择",
    timestamp: "38:42",
    topic: "观点",
    contributor: "示例编辑",
    context: "这是一段用于验证长短句排版的演示文案，并非节目原话。",
    url: podcast("不合时宜").url,
    accent: podcast("不合时宜").accent,
  },
  {
    id: "quote-demo-003",
    issue: "CARD 003",
    excerpt: "我后来才明白，记忆没有消失。它只是换了一种方式，藏进了我们讲故事的语气里。",
    podcastTitle: "日谈物语",
    episodeTitle: "演示单集：故事如何留下来",
    timestamp: "16:05",
    topic: "故事",
    contributor: "示例编辑",
    context: "这是一段用于验证故事型摘录的演示文案，并非节目原话。",
    url: podcast("日谈物语").url,
    accent: podcast("日谈物语").accent,
  },
  {
    id: "quote-demo-004",
    issue: "CARD 004",
    excerpt: "先把问题写成一句人话，再开始找答案。很多复杂，都是从我们舍不得删掉的词里长出来的。",
    podcastTitle: "展开讲讲",
    episodeTitle: "演示单集：把问题重新说一遍",
    timestamp: "47:31",
    topic: "方法",
    contributor: "示例编辑",
    context: "这是一段用于验证方法型内容的演示文案，并非节目原话。",
    url: podcast("展开讲讲").url,
    accent: podcast("展开讲讲").accent,
  },
  {
    id: "quote-demo-005",
    issue: "CARD 005",
    excerpt: "世界不会因为被解释过就变得简单，但一个好的解释，至少能让人知道下一步往哪里走。",
    podcastTitle: "声东击西",
    episodeTitle: "演示单集：我们如何理解变化",
    timestamp: "31:09",
    topic: "观点",
    contributor: "示例编辑",
    context: "这是一段用于验证来源信息密度的演示文案，并非节目原话。",
    url: podcast("声东击西").url,
    accent: podcast("声东击西").accent,
  },
  {
    id: "quote-demo-006",
    issue: "CARD 006",
    excerpt: "读一本书不是为了把它说完，而是为了让它在生活里继续发生。",
    podcastTitle: "文化有限",
    episodeTitle: "演示单集：阅读之后还剩下什么",
    timestamp: "52:20",
    topic: "片刻",
    contributor: "示例编辑",
    context: "这是一段用于验证短摘录留白的演示文案，并非节目原话。",
    url: podcast("文化有限").url,
    accent: podcast("文化有限").accent,
  },
];
