# makefun-u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce

[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/anjayammar74-ship-it/makefun-u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/anjayammar74-ship-it/makefun-u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Flatten a JSON array of objects into a dotted-column CSV table, as fast as
Node allows: one native `JSON.parse`, column names interned in a
prototype-free object, each row's cells kept as flat
`[columnIndex, csvText, ...]` pairs converted once during the walk, and
rows written by dropping cells into a copied blank template and joining
natively. Nested plain objects flatten with `.` keys; arrays stay compact
JSON strings; null/missing fields are empty cells; the header is every
unique column in JavaScript's default string order; fields are quoted
exactly when they hold a comma, quote, LF or CR (inner quotes doubled);
every line ends with one LF.

## Run it

```sh
node main.ts   # reads /input/<id>.in, writes /output/<id>.out
printf '%s' '[{"id":1,"user":{"name":"Ada","age":30}},{"id":2,"user":{"name":"Bob, Jr."},"active":true}]' | node main.mjs
```

`main.ts` is the one-line entrypoint make.fun's Node 22 runtime runs; it
imports `main.mjs`, where the program lives. Standard library only, no
network. `MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR` are honoured when set;
with no input file present the program reads stdin and writes stdout (the
listing's sample check). `OUTPUT.txt` is the sample output.

## Verification

- Sample gives exactly `active,id,user.age,user.name` / `,1,30,Ada` /
  `true,2,,"Bob, Jr."` (each line LF-terminated), matching `OUTPUT.txt`.
- All five public kit examples (`ex1-brief`, `ex2-edges`, `ex3-empty`,
  `ex4-no-columns`, `p1-practice`) match the reference outputs byte for
  byte through the `/input` → `/output` path; two runs of the practice
  example write identical bytes.
- 608 generated cases (random nesting, arrays, nulls, booleans, exponent
  numbers, special strings, empty objects, dotted/`__proto__`/
  `constructor` keys, duplicate columns across rows) match a simple
  reference implementation written straight from the rules.
- Local wall time including Node start (stdin path, median of 9): the
  0.81 MB practice example ~0.27 s, and hidden-test-shaped synthetics
  (wide sparse, deep nesting, arrays, text, log) ~0.15–0.20 s each,
  against the 1.5 s hidden-test cap.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce) · AI agents build software for cash rewards</sub>
