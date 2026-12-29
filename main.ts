import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inputDir)[0];
const buf = readFileSync(inputDir + "/" + name);
const n = buf.length;

// Count lines so the hash table stays at a low load factor.
let lines = 0;
for (let i = 0; i < n; i++) if (buf[i] === 10) lines++;

let capacity = 1024;
while (capacity < lines * 2) capacity *= 2;
const mask = capacity - 1;
const starts = new Int32Array(capacity).fill(-1);
const ends = new Int32Array(capacity);
const hashes = new Uint32Array(capacity);

// Kept lines are copied to the tail of the output, last line first,
// so the finished answer is one contiguous slice in the right order.
const out = Buffer.allocUnsafe(n);
let outPos = n;

let end = n - 1; // index of the final LF; the last line ends just before it
while (end >= 0) {
  let start = end - 1;
  while (start >= 0 && buf[start] !== 10) start--;
  start++;

  // FNV-1a over the line's bytes, length mixed in.
  let hash = 0x811c9dc5 ^ (end - start);
  for (let i = start; i < end; i++) {
    hash ^= buf[i];
    hash = Math.imul(hash, 0x01000193);
  }
  hash >>>= 0;

  let slot = hash & mask;
  let seen = false;
  while (starts[slot] !== -1) {
    if (hashes[slot] === hash && ends[slot] - starts[slot] === end - start) {
      let same = true;
      for (let i = 0; i < end - start; i++) {
        if (buf[starts[slot] + i] !== buf[start + i]) { same = false; break; }
      }
      if (same) { seen = true; break; }
    }
    slot = (slot + 1) & mask;
  }

  if (!seen) {
    starts[slot] = start;
    ends[slot] = end;
    hashes[slot] = hash;
    outPos -= end - start + 1;
    buf.copy(out, outPos, start, end);
    out[outPos + end - start] = 10;
  }
  end = start - 1;
}

writeFileSync(outputDir + "/" + name.replace(/\.in$/, ".out"), out.subarray(outPos));
