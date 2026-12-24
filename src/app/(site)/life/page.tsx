import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "生活轨迹", description: "去过的地方、生活片段与重要事件" };

export default function LifePage() {
  redirect("/#life-map");
}
