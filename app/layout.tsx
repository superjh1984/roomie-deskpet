import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    "https://crawlmate-studio.luoji2026.chatgpt.site",
  ),
  title: {
    default: "舍友桌宠｜把那张合影放出来爬",
    template: "%s · 舍友桌宠",
  },
  description:
    "舍友桌宠（Roomie DeskPet）：把合影里的人变成会在 macOS 桌面上爬行的互动桌宠。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
  openGraph: {
    title: "舍友桌宠 · Roomie DeskPet",
    description: "把那张合影，放出来爬。",
    images: ["/og.png"],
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
