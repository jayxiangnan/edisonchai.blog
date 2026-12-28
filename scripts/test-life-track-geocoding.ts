import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { LifeTrack } from "@/lib/life-track";

async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "edison-life-track-test-"));
  process.env.DATABASE_PATH = path.join(dir, "test.sqlite");
  const { lifeTrackRepository, lifeTrackSchema } = await import("@/lib/life-track");
  const { database } = await import("@/lib/database/store");
  const { publishedMappedLifeTracks } = await import("@/lib/mapped-life-tracks");
  const { geocodeCity } = await import("@/lib/geocode-city");
  const originalFetch = globalThis.fetch;
  const queries: string[] = [];
  globalThis.fetch = async input => {
    const url = new URL(String(input));
    const name = url.searchParams.get("name") || "";
    queries.push(name);
    return Response.json({ results: [{ name, country_code: "CN", longitude: 118, latitude: 32 }] });
  };
  const record = (id: string, fields: Partial<LifeTrack>) => lifeTrackSchema.parse({
    id, place: "样例里7号", published: true, ...fields,
  });
  try {
    const unknown = record("unknown", {});
    const selected = record("selected", { province: "江苏省", city: "无锡市" });
    const spoofed = record("spoofed", { province: "广东省", city: "无锡市" });
    const draft = record("draft", { province: "安徽省", city: "芜湖市", published: false });
    const explicit = record("explicit", { longitude: 118, latitude: 32 });
    const local = record("local", { place: "北京市·样例里7号" });
    const municipality = record("municipality", { province: "上海市", city: "市辖区" });
    for (const entry of [unknown, selected, spoofed, draft, explicit, local, municipality]) lifeTrackRepository.save(entry);

    const mapped = await publishedMappedLifeTracks();
    assert.deepEqual(queries, ["无锡"], "homepage must only send a validated city");
    assert.equal(mapped.find(entry => entry.id === unknown.id)?.longitude, undefined);
    assert.equal(mapped.some(entry => entry.id === draft.id), false);
    assert.equal(mapped.find(entry => entry.id === selected.id)?.longitude, 118);
    assert.equal(mapped.find(entry => entry.id === explicit.id)?.longitude, 118);
    assert.equal(mapped.find(entry => entry.id === local.id)?.longitude, 116.4053);
    assert.equal(mapped.find(entry => entry.id === municipality.id)?.longitude, 121.4737);

    // Same entry-aware lookup is used by the authenticated save route.
    queries.length = 0;
    assert.equal(await geocodeCity(draft), null);
    assert.equal(await geocodeCity(unknown), null);
    assert.equal(await geocodeCity(spoofed), null);
    assert.equal(await geocodeCity(record("fake", { province: "江苏省", city: "样例里7号" })), null);
    assert.deepEqual(await geocodeCity(explicit), [118, 32]);
    assert.deepEqual(await geocodeCity(local), [116.4053, 39.9049]);
    assert.deepEqual(queries, []);
    const other = record("other", { province: "安徽省", city: "芜湖市" });
    assert.deepEqual(await geocodeCity(other), [118, 32]);
    assert.deepEqual(queries, ["芜湖"]);
    console.log("生活轨迹定位隐私测试通过：草稿、未知地点、伪造城市、坐标及已验证城市。");
  } finally {
    globalThis.fetch = originalFetch;
    database().close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

void main().catch(error => { console.error(error); process.exitCode = 1; });
