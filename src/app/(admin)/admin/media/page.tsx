import type { Metadata } from "next";
import { readManifest } from "@/lib/media";
import { UploadZone } from "@/components/admin/upload-zone";
import { MediaLibrary } from "@/components/admin/media-library";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "媒体库" };

export default function MediaPage() {
  return (
    <div className="admin">
      <div className="admin-head"><h1>媒体库</h1></div>
      <div className="admin-card"><UploadZone /></div>
      <MediaLibrary items={readManifest()} />
    </div>
  );
}
