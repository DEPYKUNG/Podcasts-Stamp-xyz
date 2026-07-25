import type { Metadata } from "next";
import { Noto_Serif_SC, Space_Mono } from "next/font/google";
import "./globals.css";

const notoSerif = Noto_Serif_SC({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

const spaceMono = Space_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "节目封面邮局｜中文播客封面收藏",
  description: "收集小宇宙里有设计感的节目封面，保持完整 1×1 方图，不裁切，只把好设计好好留下。",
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
      <body className={`${notoSerif.variable} ${spaceMono.variable}`}>
        {children}
      </body>
    </html>
  );
}
