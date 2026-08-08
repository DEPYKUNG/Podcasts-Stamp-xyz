export const CATEGORIES = ["字体为主", "图形符号", "插画手绘", "影像人像"] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  字体为主: "TYPE-LED",
  图形符号: "SYMBOL",
  插画手绘: "ILLUSTRATION",
  影像人像: "PHOTOGRAPHY",
};

export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);
}

export type Cover = {
  id: string;
  title: string;
  author: string;
  category: Category;
  image: string;
  accent: string;
  issue: string;
  year: number;
  url: string;
  note: string;
  published_at?: string;
  isPublished?: boolean;
  volumes?: VolumeReference[];
};

export type VolumeReference = {
  number: number;
  title: string;
};

export type Volume = {
  id: string;
  number: number | null;
  title: string;
  introduction: string;
  status: "draft" | "published";
  isVisible: boolean;
  isCurrent: boolean;
  publishedAt: string | null;
  members: Cover[];
  representativeIds: string[];
};
