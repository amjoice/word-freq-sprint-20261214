import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Fastest top-10 word frequency: words are lowercase a-z separated by
// whitespace; answer is count descending, then word ascending in
// byte order, at most ten lines.
//
// Counting engine (normal texts): a single byte scan packs each word
// of up to 11 letters into one exact integer key (base 26 with a
// leading 1, so the key's magnitude gives the length) and counts it
// in a Map keyed by that number -- no string is allocated per
// occurrence. Words over 11 letters are counted in a string Map, so
// every word is compared exactly; no hash-only merging anywhere.
//
// For a large file whose sampled average word length is long, the
// native split + string Map path is faster than scanning bytes in
// JS, so that path is used instead. Both paths are exact for any
// input; the choice is only a speed heuristic.
//
// Top-10 selection for packed keys: key / 26^len reads the word as a
// base-26 fraction, whose numeric order is lexicographic order.
// Equal fractions differ only by trailing 'a's (a prefix
// relationship), where the shorter word comes first.

const POW26 = [1, 26, 676, 17576, 456976, 11881376, 308915776,
  8031810176, 208827064576, 5429503678976, 141167095653376,
  3670344486987776];

function countPacked(buf, m, lm) {
  const n = buf.length;
  let i = 0;
  while (i < n) {
    let d = buf[i] - 96; // 1..26 for a..z
    if ((d - 1) >>> 0 >= 26) { i++; continue; }
    const start = i;
    let key = 1, len = 0;
    while (i < n) {
      d = buf[i] - 96;
      if ((d - 1) >>> 0 >= 26) break;
      if (len < 11) key = key * 26 + d - 1;
      len++;
      i++;
    }
    if (len <= 11) m.set(key, (m.get(key) || 0) + 1);
    else {
      const w = buf.toString('latin1', start, i);
      lm.set(w, (lm.get(w) || 0) + 1);
    }
  }
}

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + '/' + name);

const m = new Map();
const lm = new Map();
let useSplit = false;
if (buf.length > 2500000) {
  // Large file: sample the average word length. Long-word texts go
  // through the native splitter; anything else uses the packed scan.
  let letters = 0, words = 0, inWord = false;
  for (let i = 0; i < 4096; i++) {
    const c = buf[i];
    if (c >= 97 && c <= 122) {
      letters++;
      if (!inWord) { words++; inWord = true; }
    } else inWord = false;
  }
  useSplit = words > 0 && letters > words * 16;
}
if (useSplit) {
  const parts = buf.toString('latin1').split(/[^a-z]+/);
  for (let i = 0; i < parts.length; i++) {
    const w = parts[i];
    if (w) lm.set(w, (lm.get(w) || 0) + 1);
  }
} else {
  countPacked(buf, m, lm);
}

// Candidates from packed keys: [count, lexFraction, key, len]
const top = [];
m.forEach((c, k) => {
  if (top.length === 10 && c < top[9][0]) return;
  let l = 1;
  while (POW26[l] <= k) l++;
  l--;
  const lex = k / POW26[l];
  if (top.length === 10 && c === top[9][0] &&
    (lex > top[9][1] || (lex === top[9][1] && l >= top[9][3]))) return;
  let t = top.length;
  while (t > 0) {
    const e = top[t - 1];
    if (e[0] > c) break;
    if (e[0] === c && (e[1] < lex || (e[1] === lex && e[3] < l))) break;
    t--;
  }
  top.splice(t, 0, [c, lex, k, l]);
  if (top.length > 10) top.length = 10;
});

const out = top.map((e) => {
  const ch = new Array(e[3]);
  let k = e[2];
  for (let x = e[3] - 1; x >= 0; x--) {
    const d = k % 26;
    ch[x] = d + 97;
    k = (k - d) / 26;
  }
  return [String.fromCharCode(...ch), e[0]];
});
lm.forEach((c, w) => {
  if (out.length === 10) {
    const last = out[9];
    if (c < last[1] || (c === last[1] && w >= last[0])) return;
  }
  let t = out.length;
  while (t > 0 && (out[t - 1][1] < c ||
    (out[t - 1][1] === c && out[t - 1][0] > w))) t--;
  out.splice(t, 0, [w, c]);
  if (out.length > 10) out.length = 10;
});

let s = '';
for (let i = 0; i < out.length; i++) s += out[i][0] + ' ' + out[i][1] + '\n';
const outName = name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out';
writeFileSync(outDir + '/' + outName, s);
