import "server-only";
import { getDocument, listDocuments, putDocument, transaction, putMedia } from "@/lib/database/store";
import { canPublish, type ManagedMeme } from "./rights";
import type { MemeTemplate } from "./templates";

export function managedMemes() {
  return listDocuments<ManagedMeme>("managed-meme").sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export function getManagedMeme(id: string) {
  return getDocument<ManagedMeme>("managed-meme", id);
}
export function saveManagedMeme(item: ManagedMeme, bytes?: Buffer, mime?: string) {
  transaction(() => {
    if (bytes && mime) putMedia(item.mediaKey, mime, bytes);
    putDocument("managed-meme", item.id, item);
  });
}
export function publicManagedMemes(): MemeTemplate[] {
  return managedMemes().filter(item => item.status === "published" && canPublish(item)).map(item => ({
    id: item.id, title: item.title, caption: item.title, aliases: item.tags,
    category: item.category, description: item.title,
    image: `/api/memes/media/${item.id}`,
    editable: item.edit, downloadable: item.download,
    attribution: `${item.author} · ${item.source}`,
  }));
}
