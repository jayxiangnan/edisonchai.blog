import { articles } from "../src/lib/content";
import { validateMediaReferences } from "../src/lib/media/references";

const published = articles();
const errors = validateMediaReferences(published);

console.log(`Validated ${published.length} published articles.`);
if (errors.length) {
  console.error("Media reference errors:");
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log("All media references valid.");
