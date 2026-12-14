# Packed-key word frequency sprint

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/amjoice/word-freq-sprint-20261214/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/amjoice/word-freq-sprint-20261214/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun bounty
[Fastest Top-10 Word Frequency Sprint in Node](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636).

`main.ts` (Node.js 22, standard library only) reads the only file in
`/input` (`MAKEFUN_INPUT_DIR` when set), counts lowercase `a-z` words
separated by whitespace, and writes the ten most frequent words to
`/output/<id>.out` (`MAKEFUN_OUTPUT_DIR` when set), one
`<word> <count>` per line, count descending then word ascending.

How it is fast:

- A single byte scan packs each word of up to 11 letters into one
  exact integer key (base 26 with a leading 1) and counts it in a
  `Map` keyed by that number, so no string is allocated per
  occurrence. Words over 11 letters are counted in a string `Map`;
  every word is compared exactly, never by hash alone.
- A large file with long average word length instead goes through
  the native `split` + string `Map` path, which beats a JS byte
  scan there. Both paths are exact for any input.
- Top-10 selection is exact, including ties at the 10th place:
  for packed keys, `key / 26^len` is the word as a base-26
  fraction, whose numeric order is lexicographic order, with the
  shorter word first when fractions tie (trailing `a`s / prefix).

Verified against the kit's public examples (including the practice
test) and fuzzed against a brute-force counter for ties, prefix
words, `constructor`, counts over 65,535, mixed whitespace, empty
and single-word inputs, and words up to 3,000 letters.
