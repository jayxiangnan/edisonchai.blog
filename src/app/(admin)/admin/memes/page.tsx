import { MemeManager } from "@/components/admin/meme-manager";
import { managedMemes } from "@/lib/memes/repository";
export const dynamic = "force-dynamic";
export const metadata = { title: "表情包授权管理" };
export default function Page() {
  return <div className="admin"><div className="admin-head"><div><h1>表情包授权管理</h1>
    <p className="admin-subtitle">上传素材，记录权利来源，审核后发布到工坊。</p></div></div>
    <MemeManager initial={managedMemes()} /></div>;
}
