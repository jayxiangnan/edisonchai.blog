import { seoPage } from "@/lib/seo";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = seoPage("/#life-map", "生活轨迹", "通过中国地图与时间线查看到访城市和生活事件。");

export default function LifePage() {
  redirect("/#life-map");
}
