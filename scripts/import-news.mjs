// Run from a trusted host with NEWS_IMPORT_SECRET in the environment.
const endpoint = process.env.NEWS_IMPORT_URL || "http://127.0.0.1:3000/api/jobs/news";
if (!process.env.NEWS_IMPORT_SECRET) throw new Error("NEWS_IMPORT_SECRET is required");
const response = await fetch(endpoint, {
  method: "POST",
  headers: { Authorization: `Bearer ${process.env.NEWS_IMPORT_SECRET}` },
  signal: AbortSignal.timeout(1800000),
});
if (!response.ok) throw new Error(`News import failed: HTTP ${response.status}`);
const result = await response.json();
console.log(JSON.stringify(result));
if (result.results?.some((source) => source.failed)) process.exitCode = 1;
