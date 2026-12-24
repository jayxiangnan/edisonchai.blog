import Link from "next/link";
import { LifeTrackManager } from "@/components/admin/life-track-manager";
import { lifeTrackRepository } from "@/lib/life-track";

export const dynamic = "force-dynamic";
export const metadata = { title: "生活轨迹管理" };

export default function AdminLifePage() {
  const entries = lifeTrackRepository.all();
  return <div className="admin"><div className="admin-head"><div><h1>生活轨迹</h1><p className="admin-subtitle">记录去过的地方、生活片段与重要事件</p></div><div className="admin-nav"><Link href="/#life-map" className="btn btn-secondary btn-sm" target="_blank">查看首页地图 ↗</Link></div></div><LifeTrackManager entries={entries} /></div>;
}
