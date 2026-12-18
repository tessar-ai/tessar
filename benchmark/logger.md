# Logger benchmark

`benchmark/logger.mjs` measures the TypeScript `FileTransport` and the logger plugin
with a scripted model (no network). Every file case checks the contents and order
of each JSON line. Times are medians of seven samples after two warmups and include
disposal.

```sh
pnpm --filter @tessar/logger... build
node benchmark/logger.mjs
```

To compare two builds in one process with alternating order:

```sh
node benchmark/logger.mjs --compare path/to/a/index.js path/to/b/index.js results.json
```

## Results

Measured on 2026-12-18 at commit `e287d85`: Windows x64, Node 24.22.2, Intel Core
i7-12650H. Two runs; the sequential case varied widely between them.

| Workload | Rows | Run 1 | Run 2 |
| --- | ---: | ---: | ---: |
| File writes, each awaited before the next | 1,000 | 1,694 ms | 754 ms |
| File writes, up to 32 pending | 1,000 | 66 ms | 25 ms |
| Agent, 12 scripted tasks with debug logs | 145 | 211 ms | 188 ms |

Pending writes to the same file are batched (up to 32 entries or 256 KiB), so the
concurrent case pays the file overhead once per batch. A write that is awaited on
its own is a batch of one: the transport creates the directory, opens the file,
reads its size twice, reads the tail to repair a truncated last record, writes and
closes. That costs about 0.75–1.7 ms per awaited write on this machine.
