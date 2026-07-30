import type { Metadata } from "next";
import { Studio } from "./studio";

export const metadata: Metadata = {
  title: "CrawlMate 爬友制造局",
  description:
    "上传一张合影，把里面的人做成会在 macOS 桌面爬行、点击后跪下回应的桌宠素材包。",
};

export default function Home() {
  return <Studio />;
}
