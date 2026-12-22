import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { Project } from "@/lib/projects";
import { assertSafeSlug, decodeRouteSlug } from "@/lib/content/slug";
import { contentPath, assertWritableStorage } from "@/lib/storage-paths";
import { snapshotFile } from "@/lib/content-snapshots";

const file = contentPath("projects.json");

function read(): Project[] {
  if (!fs.existsSync(file)) return [];
  try {
    const data = JSON.parse(fs.readFileSync(file, "utf8")) as unknown;
    return Array.isArray(data) ? (data as Project[]) : [];
  } catch {
    return [];
  }
}

function write(items: Project[]): void {
  assertWritableStorage();
  snapshotFile(file, "projects");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(items, null, 2)}\n`, "utf8");
}

export const projectRepository = {
  all(): Project[] {
    return read().sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  },

  get(slug: string): Project | undefined {
    const resolved = decodeRouteSlug(slug);
    return read().find((item) => item.slug === slug || item.slug === resolved);
  },

  save(project: Project, isNew: boolean): void {
    assertSafeSlug(project.slug);
    const items = read();
    const index = items.findIndex((item) => item.slug === project.slug);
    if (isNew && index >= 0) throw new Error("SLUG_CONFLICT");
    if (index >= 0) items[index] = project;
    else items.push(project);
    write(items);
  },

  remove(slug: string): void {
    const resolved = decodeRouteSlug(slug);
    assertSafeSlug(resolved);
    write(read().filter((item) => item.slug !== resolved));
  },
};
