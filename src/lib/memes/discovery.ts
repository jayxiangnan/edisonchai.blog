import "server-only";
import { memeTemplates } from "./templates";
import { publicManagedMemes } from "./repository";

// Only original illustration assets and rights-cleared published submissions are discoverable.
export function discoverableMemes() {
  return [...memeTemplates.filter(item => item.image.endsWith(".svg") && item.image.startsWith("/memes/")), ...publicManagedMemes()];
}
export function discoverableMeme(id: string) {
  return discoverableMemes().find(item => item.id === id);
}
export function memePath(id: string) {
  return `/projects/memes/${encodeURIComponent(id)}`;
}
