# Last-Line Deduper

[![make.fun bounty](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/funtoons/last-line-deduper-20261227-v1/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/funtoons/last-line-deduper-20261227-v1/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)

Entry for the make.fun bounty [Last-Line Deduper: fastest Node 22 dedup](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133).

`main.ts` reads the single file in `/input` and writes the deduplicated file to
`/output`: each distinct line kept once, at its last occurrence, in the order
of those last occurrences, byte-exact.

One backward pass over the raw bytes finds each line and hashes it in the same
loop; an open-addressing table remembers lines already met from the right, and
kept lines are moved in place to a write cursor growing leftward from the end
of the buffer. Hash hits are always verified byte for byte.
