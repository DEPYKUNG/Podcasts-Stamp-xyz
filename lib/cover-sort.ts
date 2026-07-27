import type { Cover } from "./types";

export type SortMode = "collected" | "latest" | "title" | "category";

export const SORT_LABELS: Record<SortMode, string> = {
  collected: "收录顺序",
  latest: "最新收录",
  title: "节目名称",
  category: "设计语言",
};

const issueNumber = (cover: Cover) => Number(cover.issue.match(/\d+/)?.[0] ?? Number.MAX_SAFE_INTEGER);

export function sortCovers(covers: Cover[], mode: SortMode): Cover[] {
  return [...covers].sort((a, b) => {
    if (mode === "latest") return String(b.published_at ?? "").localeCompare(String(a.published_at ?? "")) || issueNumber(a) - issueNumber(b);
    if (mode === "title") return a.title.localeCompare(b.title, "zh-Hans") || issueNumber(a) - issueNumber(b);
    if (mode === "category") return a.category.localeCompare(b.category, "zh-Hans") || issueNumber(a) - issueNumber(b);
    return issueNumber(a) - issueNumber(b);
  });
}
