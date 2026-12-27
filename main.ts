// Last-Line Deduper: keep each distinct line once, at its last occurrence,
// in the order of those last occurrences. Byte-exact, fastest Node 22 dedup.
//
// Design: one backward pass over the raw bytes. Scanning from the end finds
// each line and hashes its bytes in the same loop (FNV-1a over the reversed
// line, length folded in). An open-addressing table (hash, kept position,
// length in parallel Int32Arrays) remembers lines already met from the right,
// i.e. lines whose last occurrence has been seen. A line met for the first
// time from the right is a kept line: it is moved, in place, to the write
// cursor that grows leftward from the end of the buffer. Kept bytes never
// exceed the scanned suffix, so the destination never touches unscanned
// bytes, and the table stores the moved position for later comparisons.
// Hash hits are always verified byte for byte, so hash collisions (planted
// or accidental) cannot merge distinct lines. The table is sized from a
// 16 KiB sample of line density and doubles if it fills past the load bound,
// so any line-length distribution stays correct.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir).find((f) => f.endsWith('.in'));
const buf = readFileSync(inDir + '/' + name);
const n = buf.length;

// Size the table from the line density of a leading sample.
const sampleLen = n < 16384 ? n : 16384;
let sampleLines = 0;
let p = -1;
while ((p = buf.indexOf(10, p + 1)) >= 0 && p < sampleLen) sampleLines++;
const estLines = sampleLines > 0 ? (n * sampleLines) / sampleLen : 16;
let tcap = 1024;
while (tcap < estLines * 1.35) tcap *= 2;
let mask = tcap - 1;
let tHash = new Int32Array(tcap);
let tStart = new Int32Array(tcap); // kept position + 1; 0 = empty slot
let tLen = new Int32Array(tcap);
let used = 0;

let w = n; // write cursor: kept lines fill buf[w..n]
let e = n - 1; // exclusive end of the current line's content
while (e >= 0) {
  let h = 0x811c9dc5 | 0;
  let s = e;
  while (s > 0) {
    const b = buf[s - 1];
    if (b === 10) break;
    h ^= b;
    h = Math.imul(h, 0x01000193);
    s--;
  }
  const len = e - s;
  h ^= len;
  h ^= h >>> 16;
  let slot = h & mask;
  for (;;) {
    const os1 = tStart[slot];
    if (os1 === 0) {
      w -= len + 1;
      if (w !== s) {
        if (len < 48) {
          // Short line: a backward byte loop beats a native copy call, and
          // backward is the safe direction when destination overlaps source.
          for (let i = len - 1; i >= 0; i--) buf[w + i] = buf[s + i];
        } else {
          buf.copy(buf, w, s, e);
        }
      }
      buf[w + len] = 10;
      tHash[slot] = h;
      tStart[slot] = w + 1;
      tLen[slot] = len;
      used++;
      if (used * 10 > tcap * 7) {
        const nt = tcap * 2;
        const nmask = nt - 1;
        const nH = new Int32Array(nt);
        const nS = new Int32Array(nt);
        const nL = new Int32Array(nt);
        for (let i = 0; i < tcap; i++) {
          const v = tStart[i];
          if (v !== 0) {
            let sl = tHash[i] & nmask;
            while (nS[sl] !== 0) sl = (sl + 1) & nmask;
            nH[sl] = tHash[i];
            nS[sl] = v;
            nL[sl] = tLen[i];
          }
        }
        tcap = nt;
        mask = nmask;
        tHash = nH;
        tStart = nS;
        tLen = nL;
      }
      break;
    }
    if (tHash[slot] === h && tLen[slot] === len) {
      const os = os1 - 1;
      let eq = true;
      for (let i = 0; i < len; i++) {
        if (buf[s + i] !== buf[os + i]) { eq = false; break; }
      }
      if (eq) break; // seen from the right already: not the last copy
    }
    slot = (slot + 1) & mask;
  }
  e = s - 1;
}

writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', buf.subarray(w));
