import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "播客集邮册｜收藏值得多看一眼的播客封面",
  description:
    "一份由编者持续整理的中文播客封面收藏，按设计语言翻阅、发现和收藏好设计。",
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
