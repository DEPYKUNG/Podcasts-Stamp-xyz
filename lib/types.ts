export type Cover = {
  id: string;
  title: string;
  author: string;
  category: "文化" | "生活" | "社会" | "叙事";
  image: string;
  accent: string;
  issue: string;
  year: number;
  url: string;
  note: string;
};
