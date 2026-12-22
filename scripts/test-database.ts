import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "edison-db-test-"));
  process.env.DATABASE_PATH = path.join(dir, "test.sqlite");
  const store = await import("@/lib/database/store");
  const { readingRepository } = await import("@/lib/reading/repository");
  const { addComment, visibleComments, removeComment } = await import("@/lib/comments/repository");

  try {
    store.putDocument("post", "example", { title: "first" });
    store.putDocument("post", "example", { title: "second" });
    assert.deepEqual(store.getDocument("post", "example"), { title: "second" });
    assert.throws(() =>
      store.transaction(() => {
        store.putDocument("post", "rollback", {});
        throw new Error("rollback");
      }),
    );
    assert.equal(store.getDocument("post", "rollback"), undefined);
    const series = {
      title: "Test",
      slug: "test",
      description: "Test",
      featured: false,
      order: 1,
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    };
    readingRepository.saveSeries(series, true);
    const chapter = {
      title: "Chapter",
      slug: "one",
      summary: "",
      body: "Text",
      order: 1,
      draft: false,
      updated: "2026-01-01",
      readingTime: 1,
    };
    readingRepository.saveChapter("test", chapter, true);
    assert.throws(() =>
      readingRepository.saveChapters("test", [{ ...chapter, slug: "two" }, chapter]),
    );
    assert.equal(readingRepository.chapter("test", "two"), undefined);
    const input = {
      targetType: "post" as const,
      targetSlug: "example",
      author: "Reader",
      body: "Hello",
    };
    const root = addComment(input, { isAdmin: false });
    addComment({ ...input, parentId: root.id }, { isAdmin: false });
    assert.equal(visibleComments("post", "example")[0].replies.length, 1);
    assert.equal(removeComment(root.id), true);
    assert.equal(visibleComments("post", "example").length, 0);
    store.putMedia("file", "audio/mpeg", Buffer.from("abcdef"));
    assert.equal(store.mediaInfo("file")?.size, 6);
    assert.equal(Buffer.from(store.mediaSlice("file", 2, 3) ?? []).toString(), "cde");
    readingRepository.removeSeries("test");
    assert.equal(readingRepository.get("test"), undefined);
    console.log("数据库事务、版本、连载、评论与媒体测试通过。");
  } finally {
    store.database().close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
