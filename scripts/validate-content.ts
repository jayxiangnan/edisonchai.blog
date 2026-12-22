import { articles } from "../src/lib/content";
import { validateMediaReferences } from "../src/lib/media/references";
import { readingRepository } from "../src/lib/reading/repository";

const published = articles();
const errors = validateMediaReferences(published);
const series = readingRepository.all();
const chapters = series.reduce((sum, item) => sum + item.chapters.length, 0);

console.log(`Validated ${published.length} published articles.`);
console.log(`Validated ${series.length} reading series and ${chapters} chapters.`);
if (errors.length) {
  console.error("Media reference errors:");
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log("All media references valid.");
