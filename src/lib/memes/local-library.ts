export type LocalMeme = { id: string; title: string; caption: string; tags: string[]; image: Blob; createdAt: number };

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("edison-meme-library", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("memes", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function localMemes(action: "list" | "save" | "delete", value?: LocalMeme | string): Promise<LocalMeme[]> {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("memes", action === "list" ? "readonly" : "readwrite");
      const store = tx.objectStore("memes");
      if (action === "save" && value && typeof value !== "string") store.put(value);
      if (action === "delete" && typeof value === "string") store.delete(value);
      const request = store.getAll();
      let result: LocalMeme[] = [];
      request.onsuccess = () => { result = request.result as LocalMeme[]; };
      tx.oncomplete = () => resolve(result.sort((a, b) => b.createdAt - a.createdAt));
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}
