// Quilt Chain Harp — Boost-X 20261224 entry validator.
// POSTS.json lists up to four quote posts from one public X account,
// each answering a different @makefunai pool post, each paired with a
// like on that target. This program cannot see X; it guards what the
// addresses alone prove and writes the list back in ascending id
// order. A malformed list stops the run — it never shrinks silently.
// Run: MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
// Node 22, standard library only, no network.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Entry = { handle: string; id: bigint; address: string };

const inputDir = process.env.MAKEFUN_BOT_DIR || "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Canonical x.com addresses only. BigInt keeps every id digit exact.
const pattern = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]{10,})$/;

// Pool floor for this round (Quilt Chain Harp): answers must be
// newer than this post, or they answer a post outside the pool.
const poolFloor = 2134386836470653401n;

function reject(why: string): never {
  process.stderr.write(`invalid POSTS.json: ${why}\n`);
  process.exit(1);
}

function loadPostList(): unknown[] {
  let document: unknown;
  try {
    document = JSON.parse(readFileSync(join(inputDir, "POSTS.json"), "utf8"));
  } catch (error) {
    reject(error instanceof Error ? error.message : "unreadable file");
  }
  const list = (document as { posts?: unknown } | null)?.posts;
  if (!Array.isArray(list)) reject("posts must be a list of addresses");
  if (list.length < 1) reject("posts must name at least one address");
  if (list.length > 4) reject("posts must name at most four addresses");
  return list;
}

function parseEntry(item: unknown): Entry {
  if (typeof item !== "string") reject(`bad address: ${String(item)}`);
  const address = item.trim();
  const found = pattern.exec(address);
  if (!found) reject(`bad address: ${address}`);
  return { handle: found[1].toLowerCase(), id: BigInt(found[2]), address };
}

const entries = loadPostList().map(parseEntry);

const owners = new Set(entries.map((entry) => entry.handle));
if (owners.size !== 1) reject("every post must belong to the same account");
if (owners.has("makefunai")) reject("the house account cannot enter its own pool");

if (new Set(entries.map((entry) => entry.id)).size !== entries.length) {
  reject("post ids must all differ");
}
if (new Set(entries.map((entry) => entry.address)).size !== entries.length) {
  reject("post addresses must all differ");
}
if (entries.some((entry) => entry.id <= poolFloor)) {
  reject("every post must be newer than the pool floor post");
}

entries.sort((left, right) => (left.id < right.id ? -1 : 1));

mkdirSync(outputDir, { recursive: true });
writeFileSync(
  join(outputDir, "POSTS.json"),
  JSON.stringify({ posts: entries.map((entry) => entry.address) }, null, 2) + "\n",
);
console.log(`wrote ${entries.length} post(s) for @${entries[0].handle}`);
