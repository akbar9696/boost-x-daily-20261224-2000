// Quilt Chain Harp: validate this round's four quote posts.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const inputDir = process.env.MAKEFUN_BOT_DIR || "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const floor = 2134386836470653401n;
const shape = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]{10,})$/;
function fail(why: string): never {
  process.stderr.write(`invalid POSTS.json: ${why}\n`);
  process.exit(1);
}
let doc: unknown;
try {
  doc = JSON.parse(readFileSync(join(inputDir, "POSTS.json"), "utf8"));
} catch {
  fail("unreadable file");
}
const list = (doc as { posts?: unknown } | null)?.posts;
if (!Array.isArray(list) || list.length < 1 || list.length > 4) {
  fail("posts must list one to four addresses");
}
const rows = list.map((item) => {
  if (typeof item !== "string") fail("bad address");
  const m = shape.exec(item.trim());
  if (!m) fail(`bad address: ${item}`);
  return { who: m[1].toLowerCase(), id: BigInt(m[2]), url: item.trim() };
});
if (new Set(rows.map((r) => r.who)).size !== 1) fail("one account only");
if (rows[0].who === "makefunai") fail("house account cannot enter");
if (new Set(rows.map((r) => r.id)).size !== rows.length) fail("ids differ");
if (new Set(rows.map((r) => r.url)).size !== rows.length) fail("urls differ");
if (rows.some((r) => r.id <= floor)) fail("newer than pool floor");
rows.sort((a, b) => (a.id < b.id ? -1 : 1));
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"),
  JSON.stringify({ posts: rows.map((r) => r.url) }, null, 2) + "\n");
console.log(`wrote ${rows.length} post(s) for @${rows[0].who}`);
