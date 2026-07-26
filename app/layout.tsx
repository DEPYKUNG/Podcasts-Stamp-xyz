import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "小宇宙集邮册｜中文播客封面收藏",
  description:
    "收录小宇宙上的播客好封面，像翻一本集邮册那样欣赏中文播客的视觉。",
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
