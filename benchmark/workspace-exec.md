# Workspace command baseline

The benchmark calls `createExecCommand({ root })` through the public Workspace entry,
without a sandbox. It checks the returned text, truncation and exit code after every
sample. The reference spawns the same shell command and drains the same pipes while
counting bytes. It compares process startup and I/O without retaining or formatting
command output.

## Run

```powershell
pnpm --filter @tessar/workspace build
node benchmark/workspace-exec.mjs
```

To compare another build on the same machine, pass its built entry point as the
first argument:

```powershell
node benchmark/workspace-exec.mjs path/to/workspace/dist/index.js
```

## Results

Measured on 2026-12-18 at commit `e287d85`: Windows x64, Node 24.22.2, Intel Core
i7-12650H. One run of seven warmups and 40 samples per variant and case, with
alternating variant order. Times are in milliseconds.

| Workload | `exec_command` p50 | `exec_command` p95 | Spawn and drain p50 | Spawn and drain p95 |
| --- | ---: | ---: | ---: | ---: |
| Shell runs `exit 0` | 19.12 | 22.11 | 19.18 | 24.05 |
| Node child writes `ok` | 58.22 | 63.20 | 58.22 | 63.37 |
| Node child writes 2,200 short lines | 57.16 | 64.34 | 58.58 | 65.73 |
| Node child writes 4 MiB | 67.41 | 74.35 | 65.52 | 73.80 |

The 2,200-line case returns the last 2,000 lines. The 4 MiB case returns 800
64-byte lines for 50 KiB.

`exec_command` stays within about 2 ms of spawning and draining the same command:
the time is process startup and pipe I/O, not output handling. These are warmed,
sequential calls on one machine; they do not cover sandboxed commands.
